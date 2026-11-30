import { SkinpricerError } from "./errors/base";
import {
  APIError,
  PermissionError,
  RateLimitError,
} from "./errors/http-errors";
import { NetworkError, ParseError } from "./errors/network-errors";
import type { RequestOptions } from "./http/http-client";
import type { WebSocketEventLike } from "./http/types";
import { getMeta } from "./meta";
import type { PricesResource } from "./resources/prices";
import type { Game } from "./types/games";
import type {
  LatestPriceItem,
  LatestPricesChange,
  LatestPricesFeedFilter,
  LatestPricesFeedResetReason,
  LatestPricesFeedSide,
  LatestPricesLink,
  LatestPricesResponse,
} from "./types/prices";
import { sleep } from "./utils/sleep";

export interface LatestPricesSyncResult {
  /** Whether a new snapshot was loaded, first or after a reset. */
  snapshot: boolean;
  /** The links applied after the last snapshot loaded. */
  links: LatestPricesLink[];
}

export interface LatestPricesStreamOptions {
  /** Aborting it closes the stream, and `stream()` resolves. */
  signal?: AbortSignal;
  /** Called after each link is applied. */
  onLink?: (link: LatestPricesLink) => void;
  /** Called after a snapshot loads, with the reason when a reset caused it. */
  onSnapshot?: (reason: LatestPricesFeedResetReason | null) => void;
}

const RECENT_LINKS = 1024;
const MAX_FAILED_OPENS = 10;
const MAX_RECONNECT_DELAY_MS = 30_000;
const CLOSE_KEY_NOT_ADMITTED = 4003;

/** The version an ETag names: `W/"…"`, quoted or bare. */
function cursorVersion(cursor: string): string {
  return cursor
    .trim()
    .replace(/^W\//, "")
    .replace(/^"(.*)"$/, "$1");
}

function isFeedReset(error: unknown): boolean {
  return error instanceof APIError && error.status === 410;
}

function messageText(data: unknown): string {
  if (typeof data === "string") return data;
  if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
    return new TextDecoder().decode(data);
  }
  throw new ParseError("The price stream sent a message that is not text.");
}

function replacePoint<T extends { market: string }>(
  points: T[],
  market: string,
  value: T | null,
): void {
  const index = points.findIndex((point) => point.market === market);
  if (value === null) {
    if (index >= 0) points.splice(index, 1);
  } else if (index >= 0) {
    points[index] = value;
  } else {
    points.push(value);
  }
}

type StreamEnd =
  | { kind: "closed"; code: number; opened: boolean }
  | { kind: "failed"; error: unknown };

type LatestPricesEnvelope = Omit<
  LatestPricesResponse,
  "generatedAt" | "game" | "items" | "itemCount"
>;

/** A snapshot load that a later attempt cannot fix: a 4xx other than 408 and 429. */
function isFinalLoadError(error: unknown): boolean {
  return (
    error instanceof APIError &&
    error.status !== undefined &&
    error.status >= 400 &&
    error.status < 500 &&
    error.status !== 408 &&
    error.status !== 429
  );
}

function reconnectDelayMs(failures: number): number {
  return Math.min(1000 * 2 ** failures, MAX_RECONNECT_DELAY_MS);
}

function retryAfterMs(error: unknown): number {
  const seconds =
    error instanceof RateLimitError
      ? error.retryAfterSeconds
      : error instanceof SkinpricerError
        ? error.rateLimit?.retryAfterSeconds
        : null;
  return seconds !== null && seconds !== undefined && seconds > 0
    ? seconds * 1000
    : 0;
}

/** The snapshot copy itself: no transport, every change applied in memory. */
class LatestPricesCopy {
  readonly filter: LatestPricesFeedFilter;
  private readonly marketSet?: ReadonlySet<string>;
  private readonly itemSet?: ReadonlySet<string>;
  private readonly asks: boolean;
  private readonly bids: boolean;
  private readonly best: boolean;

  readonly byId = new Map<string, LatestPriceItem>();
  private readonly applied = new Set<string>();
  private envelope = {} as LatestPricesEnvelope;
  private generatedAt = "";
  version: string | null = null;

  constructor(
    readonly game: Game,
    given: LatestPricesFeedFilter,
  ) {
    // As the API reads them: entries trimmed, an empty list selects everything.
    const list = (values?: string[], lower = false) => {
      const kept = (values ?? [])
        .map((value) => (lower ? value.trim().toLowerCase() : value.trim()))
        .filter((value) => value !== "");
      return kept.length > 0 ? kept : undefined;
    };
    const markets = list(given.markets, true);
    const items = list(given.items);
    const sides = list(given.sides, true) as LatestPricesFeedSide[] | undefined;
    this.filter = { markets, items, sides, best: given.best };
    if (markets) this.marketSet = new Set(markets);
    if (items) this.itemSet = new Set(items);
    this.asks = !sides || sides.includes("ask");
    this.bids = !sides || sides.includes("bid");
    this.best = given.best ?? !markets;
  }

  toSnapshot(): LatestPricesResponse {
    const items = [...this.byId.values()].sort((a, b) =>
      a.canonicalItemId < b.canonicalItemId
        ? -1
        : a.canonicalItemId > b.canonicalItemId
          ? 1
          : 0,
    );
    return {
      generatedAt: this.generatedAt,
      game: this.game,
      ...this.envelope,
      items,
      itemCount: items.length,
    };
  }

  load(snapshot: LatestPricesResponse, cursor: string): void {
    const { generatedAt, game, items, itemCount, ...envelope } = snapshot;
    this.envelope = envelope;
    this.generatedAt = generatedAt;
    this.byId.clear();
    this.applied.clear();
    for (const item of items) {
      if (this.itemSet && !this.itemSet.has(item.canonicalItemId)) continue;
      this.byId.set(item.canonicalItemId, {
        ...item,
        bestAsk: this.best && this.asks ? item.bestAsk : null,
        bestBid: this.best && this.bids ? item.bestBid : null,
        markets: this.asks ? item.markets.filter(this.selected, this) : [],
        buyOrders: this.bids ? item.buyOrders.filter(this.selected, this) : [],
      });
    }
    this.version = cursorVersion(cursor);
  }

  apply(link: LatestPricesLink): boolean {
    const to = cursorVersion(link.to);
    if (this.applied.has(to)) return false;
    if (this.version === null || cursorVersion(link.from) !== this.version) {
      throw new SkinpricerError(
        `The link from ${link.from} does not continue the copy at ${this.version ?? "no snapshot"}.`,
      );
    }
    this.check(link.changes);
    for (const change of link.changes) this.applyChange(change);
    if (link.envelope) {
      this.envelope = { ...link.envelope } as LatestPricesEnvelope;
    }
    this.generatedAt = link.generatedAt;
    this.version = to;
    this.applied.add(to);
    if (this.applied.size > RECENT_LINKS) {
      this.applied.delete(this.applied.values().next().value as string);
    }
    return true;
  }

  /** Throws before anything changes when a change names an item the copy would not hold. */
  private check(changes: LatestPricesChange[]): void {
    const held = new Map<string, boolean>();
    for (const change of changes) {
      if (change.field === "name") {
        held.set(change.item, change.value !== null);
      } else if (!(held.get(change.item) ?? this.byId.has(change.item))) {
        throw new SkinpricerError(
          `Change ${change.id} is for item ${change.item}, which the copy does not hold.`,
        );
      }
    }
  }

  private selected(point: { market: string }): boolean {
    return !this.marketSet || this.marketSet.has(point.market.toLowerCase());
  }

  private itemOf(change: LatestPricesChange): LatestPriceItem {
    return this.byId.get(change.item) as LatestPriceItem;
  }

  private applyChange(change: LatestPricesChange): void {
    switch (change.field) {
      case "name": {
        if (change.value === null) {
          this.byId.delete(change.item);
          return;
        }
        const item = this.byId.get(change.item);
        if (item) {
          item.name = change.value;
        } else {
          this.byId.set(change.item, {
            name: change.value,
            canonicalItemId: change.item,
            bestAsk: null,
            bestBid: null,
            markets: [],
            buyOrders: [],
          });
        }
        return;
      }
      case "bestAsk":
      case "bestBid":
        this.itemOf(change)[change.field] = change.value;
        return;
      case "markets":
        replacePoint(this.itemOf(change).markets, change.market, change.value);
        return;
      case "buyOrders":
        replacePoint(
          this.itemOf(change).buyOrders,
          change.market,
          change.value,
        );
        return;
    }
  }
}

/**
 * A local copy of `GET /v2/prices/latest` for one game, kept current from
 * the change feed. Items and points it returns are live: read them, do not
 * modify them.
 *
 * With a filter the copy holds only what the filter selects: the selected
 * items, and in each the selected markets and sides. `bestAsk` and `bestBid`
 * are null when the filter does not send their changes.
 */
export class LatestPricesMirror {
  readonly game: Game;
  private readonly copy: LatestPricesCopy;

  constructor(
    private readonly prices: PricesResource,
    params: { game: Game } & LatestPricesFeedFilter,
  ) {
    const { game, ...given } = params;
    this.game = game;
    this.copy = new LatestPricesCopy(game, given);
  }

  /** The version of the snapshot the copy equals, or null before a snapshot loads. */
  get cursor(): string | null {
    return this.copy.version;
  }

  get size(): number {
    return this.copy.byId.size;
  }

  item(canonicalItemId: string): LatestPriceItem | undefined {
    return this.copy.byId.get(canonicalItemId);
  }

  items(): IterableIterator<LatestPriceItem> {
    return this.copy.byId.values();
  }

  /** The copy in snapshot form, items ordered by `canonicalItemId`. */
  toSnapshot(): LatestPricesResponse {
    return this.copy.toSnapshot();
  }

  /**
   * Replaces the copy with a `latestAll()` snapshot read without `currency`
   * or `include`. `cursor` is its
   * ETag, or the `to` of the last link applied to a copy saved earlier.
   */
  load(snapshot: LatestPricesResponse, cursor: string): void {
    this.copy.load(snapshot, cursor);
  }

  /**
   * Applies one link and moves the cursor to its `to`. Returns false for a
   * link already applied. A link that does not start at the cursor, or that
   * changes an item the copy does not hold, throws and leaves the copy as it
   * was; the copy then needs a new snapshot.
   */
  apply(link: LatestPricesLink): boolean {
    return this.copy.apply(link);
  }

  /** Loads a new default snapshot of the game. */
  async reset(options?: RequestOptions): Promise<void> {
    const snapshot = await this.prices.latestAll({ game: this.game }, options);
    const etag = getMeta(snapshot)?.headers.get("etag");
    if (!etag) {
      throw new ParseError("The price snapshot has no ETag to resume from.");
    }
    this.load(snapshot, etag);
  }

  /**
   * Brings the copy up to date over HTTP: loads a snapshot when there is
   * none or the feed answers with a reset, then applies every link after
   * the cursor.
   */
  async sync(options?: RequestOptions): Promise<LatestPricesSyncResult> {
    const result: LatestPricesSyncResult = { snapshot: false, links: [] };
    if (this.copy.version === null) {
      await this.reset(options);
      result.snapshot = true;
    }
    for (;;) {
      let page;
      try {
        page = await this.prices.changes(
          { ...this.copy.filter, game: this.game, since: this.cursorOrThrow() },
          options,
        );
      } catch (error) {
        if (!isFeedReset(error) || result.snapshot) throw error;
        await this.reset(options);
        result.snapshot = true;
        result.links = [];
        continue;
      }
      for (const link of page.links) {
        if (this.apply(link)) result.links.push(link);
      }
      if (page.complete || page.links.length === 0) return result;
    }
  }

  /**
   * Keeps the copy current over the WebSocket until `signal` aborts. It
   * resumes from the cursor after a disconnect and loads a new snapshot
   * after a reset. A snapshot that fails to load is retried like a stream
   * that fails to open, after `Retry-After` when the error carries one. It
   * rejects when the key is no longer admitted, when the stream or the
   * snapshot cannot be opened 10 times in a row, when the snapshot answers
   * with a 4xx other than 408 or 429, or when a callback throws.
   */
  async stream(options: LatestPricesStreamOptions = {}): Promise<void> {
    const { signal } = options;
    let failures = 0;
    let reason: LatestPricesFeedResetReason | null = null;
    try {
      while (!signal?.aborted) {
        if (this.copy.version === null) {
          try {
            await this.reset({ signal });
          } catch (error) {
            if (signal?.aborted || isFinalLoadError(error)) throw error;
            failures += 1;
            if (failures >= MAX_FAILED_OPENS) throw error;
            await sleep(
              Math.max(reconnectDelayMs(failures), retryAfterMs(error)),
              signal,
            );
            continue;
          }
          options.onSnapshot?.(reason);
          reason = null;
          if (signal?.aborted) return;
        }
        const end = await this.connect(options, (next) => {
          reason = next;
        });
        if (signal?.aborted) return;
        if (end.kind === "failed") throw end.error;
        if (end.code === CLOSE_KEY_NOT_ADMITTED) {
          throw new PermissionError(
            "The API key is no longer admitted to the price stream.",
          );
        }
        failures = end.opened ? 0 : failures + 1;
        if (failures >= MAX_FAILED_OPENS) {
          throw new NetworkError(
            `The price stream could not be opened ${failures} times in a row.`,
          );
        }
        await sleep(reconnectDelayMs(failures), signal);
      }
    } catch (error) {
      if (signal?.aborted) return;
      throw error;
    }
  }

  private connect(
    options: LatestPricesStreamOptions,
    onReset: (reason: LatestPricesFeedResetReason) => void,
  ): Promise<StreamEnd> {
    const { signal } = options;
    return new Promise<StreamEnd>((resolve) => {
      let opened = false;
      let failure: { error: unknown } | null = null;
      const socket = this.prices.stream({
        ...this.copy.filter,
        game: this.game,
        since: this.cursorOrThrow(),
      });
      const onAbort = () => socket.close(1000);
      signal?.addEventListener("abort", onAbort, { once: true });
      if (signal?.aborted) onAbort();
      // A close event follows every error; the ws package throws an error without a listener.
      socket.addEventListener("error", () => {});

      socket.addEventListener("message", (event: WebSocketEventLike) => {
        if (failure) return;
        opened = true;
        let applied: LatestPricesLink | null = null;
        try {
          const message = JSON.parse(messageText(event.data)) as {
            type?: unknown;
            reason?: unknown;
          };
          if (message.type === "reset") {
            this.copy.version = null;
            onReset(message.reason as LatestPricesFeedResetReason);
          } else if (message.type === "link") {
            const link = message as LatestPricesLink;
            if (this.apply(link)) applied = link;
          }
        } catch {
          // A message that cannot be applied leaves the copy behind the feed.
          this.copy.version = null;
          socket.close(1000);
          return;
        }
        if (!applied) return;
        try {
          options.onLink?.(applied);
        } catch (error) {
          failure = { error };
          socket.close(1000);
        }
      });
      socket.addEventListener("close", (event: WebSocketEventLike) => {
        signal?.removeEventListener("abort", onAbort);
        // 4009 follows a reset message; without one the cursor is lost too.
        if (event.code === 4009) this.copy.version = null;
        resolve(
          failure
            ? { kind: "failed", error: failure.error }
            : { kind: "closed", code: event.code ?? 1006, opened },
        );
      });
    });
  }

  private cursorOrThrow(): string {
    if (this.copy.version === null) {
      throw new SkinpricerError("The copy has no snapshot loaded.");
    }
    return this.copy.version;
  }
}
