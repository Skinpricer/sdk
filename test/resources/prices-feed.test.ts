import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APIError,
  AuthenticationError,
  NetworkError,
  PermissionError,
  ServerError,
  SkinpricerClient,
  type LatestPriceItem,
  type LatestPricesLink,
  type LatestPricesResponse,
  type LatestPricesStreamMessage,
  type WebSocketEventLike,
  type WebSocketLike,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

/**
 * A chain of nine published snapshots, the links between them, and the same
 * links under two filters, as the API serves them.
 */
interface Chain {
  etag: string;
  filters: Record<string, Record<string, string>>;
  first: LatestPricesResponse;
  last: LatestPricesResponse;
  links: Record<"all" | "filtered" | "asks", LatestPricesLink[]>;
}

const chainJson = readFileSync(
  new URL("../fixtures/latest-prices-chain.json", import.meta.url),
  "utf8",
);
const chain = JSON.parse(chainJson) as Chain;
const lastLink = (links: LatestPricesLink[]) =>
  links[links.length - 1] as LatestPricesLink;

const TIME_FIELDS = new Set([
  "fetchedAt",
  "updatedAt",
  "sourceUpdatedAt",
  "sourceAgeSeconds",
]);

function withoutTimes(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutTimes);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !TIME_FIELDS.has(key))
        .map(([key, field]) => [key, withoutTimes(field)]),
    );
  }
  return value;
}

/** Points keyed by market: the feed does not keep their order. */
function comparable(snapshot: LatestPricesResponse): unknown {
  const byMarket = (points: { market: string }[]) =>
    Object.fromEntries(points.map((point) => [point.market, point]));
  return withoutTimes({
    ...snapshot,
    items: snapshot.items.map((item) => ({
      ...item,
      markets: byMarket(item.markets),
      buyOrders: byMarket(item.buyOrders),
    })),
  });
}

function filtered(
  snapshot: LatestPricesResponse,
  select: {
    items?: string[];
    markets?: string[];
    asks: boolean;
    bids: boolean;
    best: boolean;
  },
): LatestPricesResponse {
  const market = (point: { market: string }) =>
    !select.markets || select.markets.includes(point.market);
  const items = snapshot.items
    .filter(
      (item) => !select.items || select.items.includes(item.canonicalItemId),
    )
    .map(
      (item): LatestPriceItem => ({
        ...item,
        bestAsk: select.best && select.asks ? item.bestAsk : null,
        bestBid: select.best && select.bids ? item.bestBid : null,
        markets: select.asks ? item.markets.filter(market) : [],
        buyOrders: select.bids ? item.buyOrders.filter(market) : [],
      }),
    );
  return { ...snapshot, items, itemCount: items.length };
}

function setup(responses: MockResponseInit | MockResponseInit[]) {
  const mock = createMockFetch(responses);
  const sockets: FakeSocket[] = [];
  const scripts: ((socket: FakeSocket) => void)[] = [];
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
    retry: false,
    webSocket: (url, headers) => {
      const socket = new FakeSocket(url, headers);
      const script = scripts[sockets.length];
      sockets.push(socket);
      setTimeout(() => script?.(socket), 0);
      return socket;
    },
  });
  return { client, mock, sockets, scripts };
}

class FakeSocket implements WebSocketLike {
  private readonly listeners = new Map<
    string,
    ((event: WebSocketEventLike) => void)[]
  >();
  closedWith: number | null = null;

  constructor(
    readonly url: string,
    readonly headers: Record<string, string>,
  ) {}

  get since(): string | null {
    return new URL(this.url).searchParams.get("since");
  }

  addEventListener(
    type: string,
    listener: (event: WebSocketEventLike) => void,
  ): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  close(code = 1000): void {
    this.serverClose(code);
  }

  send(message: unknown): void {
    if (this.closedWith !== null) return;
    for (const listener of this.listeners.get("message") ?? []) {
      listener({ data: JSON.stringify(message) });
    }
  }

  /** Fails like the ws package: an error event, which throws without a listener, then a close. */
  fail(): void {
    const listeners = this.listeners.get("error") ?? [];
    if (listeners.length === 0) throw new Error("Unhandled error event");
    for (const listener of listeners) listener({});
    this.serverClose(1006);
  }

  serverClose(code: number): void {
    if (this.closedWith !== null) return;
    this.closedWith = code;
    for (const listener of this.listeners.get("close") ?? []) {
      listener({ code });
    }
  }
}

const hello = (since: string) => ({
  type: "hello",
  game: "cs2",
  since,
  head: since,
  filter: { markets: null, items: null, sides: null, best: true },
  retentionSeconds: 900,
});

const snapshotResponse = (
  snapshot: LatestPricesResponse,
  version: string,
): MockResponseInit => ({
  json: snapshot,
  headers: { etag: `W/"${version}"` },
});

afterEach(() => {
  vi.useRealTimers();
});

describe("prices.changes", () => {
  it("requests links after the cursor with the filter", async () => {
    const page = {
      game: "cs2",
      since: "abc",
      head: "def",
      complete: true,
      retentionSeconds: 900,
      links: [],
    };
    const { client, mock } = setup({ json: page });
    await expect(
      client.prices.changes({
        game: "cs2",
        since: 'W/"abc"',
        markets: ["csfloat", "skinport"],
        items: ["cm1"],
        sides: ["ask"],
        best: true,
      }),
    ).resolves.toEqual(page);
    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/prices/latest/changes?game=cs2&since=W%2F%22abc%22&markets=csfloat%2Cskinport&items=cm1&sides=ask&best=true",
    );
  });

  it("rejects an unresumable cursor with a 410 APIError", async () => {
    const { client } = setup({
      status: 410,
      json: {
        success: false,
        error: {
          code: "FEED_RESET",
          message: "Take a new snapshot.",
          details: { reason: "cursor_unknown" },
        },
      },
    });
    const error = await client.prices
      .changes({ game: "rust", since: "abc" })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(APIError);
    expect(error).toMatchObject({ status: 410, code: "FEED_RESET" });
  });
});

describe("prices.mirror", () => {
  it("replays a recorded chain to the last snapshot", () => {
    const { client } = setup({ json: {} });
    const mirror = client.prices.mirror({ game: "cs2" });
    mirror.load(chain.first, chain.etag);
    for (const link of chain.links.all) expect(mirror.apply(link)).toBe(true);

    const replayed = mirror.toSnapshot();
    expect(comparable(replayed)).toEqual(comparable(chain.last));
    expect(replayed.items.map((item) => item.canonicalItemId)).toEqual(
      chain.last.items.map((item) => item.canonicalItemId),
    );
    expect(replayed.itemCount).toBe(chain.last.itemCount);
    expect(mirror.cursor).toBe(lastLink(chain.links.all).to);
    // Only the time fields kept their value as of each point's last change.
    expect(withoutTimes(replayed)).not.toEqual(replayed);
  });

  it("replays the recorded links read as stream messages", () => {
    const { links } = JSON.parse(chainJson) as {
      links: { all: LatestPricesStreamMessage[] };
    };
    const { client } = setup({ json: {} });
    const mirror = client.prices.mirror({ game: "cs2" });
    mirror.load(chain.first, chain.etag);
    for (const message of links.all) {
      expect(message.type).toBe("link");
      if (message.type === "link") expect(mirror.apply(message)).toBe(true);
    }
    expect(comparable(mirror.toSnapshot())).toEqual(comparable(chain.last));
  });

  it("holds only what a filter selects", () => {
    const { client } = setup({ json: {} });
    const { markets, items } = chain.filters.filtered as {
      markets: string;
      items: string;
    };
    const mirror = client.prices.mirror({
      game: "cs2",
      markets: markets.split(",").map((market) => ` ${market.toUpperCase()} `),
      items: items.split(","),
    });
    mirror.load(chain.first, chain.etag);
    for (const link of chain.links.filtered) mirror.apply(link);
    expect(comparable(mirror.toSnapshot())).toEqual(
      comparable(
        filtered(chain.last, {
          markets: markets.split(","),
          items: items.split(","),
          asks: true,
          bids: true,
          best: false,
        }),
      ),
    );

    const asks = client.prices.mirror({ game: "cs2", sides: ["ask"] });
    asks.load(chain.first, chain.etag);
    for (const link of chain.links.asks) asks.apply(link);
    expect(comparable(asks.toSnapshot())).toEqual(
      comparable(filtered(chain.last, { asks: true, bids: false, best: true })),
    );
  });

  it("treats empty filter lists as selecting everything", () => {
    const { client } = setup({ json: {} });
    const mirror = client.prices.mirror({
      game: "cs2",
      markets: [" "],
      items: [],
      sides: [],
    });
    mirror.load(chain.first, chain.etag);
    for (const link of chain.links.all) mirror.apply(link);
    expect(comparable(mirror.toSnapshot())).toEqual(comparable(chain.last));
  });

  it("skips a link already applied and refuses one that does not continue", () => {
    const { client } = setup({ json: {} });
    const mirror = client.prices.mirror({ game: "cs2" });
    const [first, second, third] = chain.links.all as [
      LatestPricesLink,
      LatestPricesLink,
      LatestPricesLink,
    ];
    mirror.load(chain.first, chain.etag);
    mirror.apply(first);
    mirror.apply(second);
    const before = JSON.stringify(mirror.toSnapshot());
    expect(mirror.apply(first)).toBe(false);
    expect(mirror.apply(second)).toBe(false);
    expect(JSON.stringify(mirror.toSnapshot())).toBe(before);
    expect(mirror.cursor).toBe(second.to);

    const other = client.prices.mirror({ game: "cs2" });
    other.load(chain.first, chain.etag);
    expect(() => other.apply(third)).toThrow(/does not continue/);
    expect(other.cursor).toBe(first.from);
  });

  it("applies a link whole or not at all", () => {
    const { client } = setup({ json: {} });
    const mirror = client.prices.mirror({ game: "cs2" });
    const link = chain.links.all[0] as LatestPricesLink;
    const [first, second] = link.changes as [
      LatestPricesLink["changes"][number],
      LatestPricesLink["changes"][number],
    ];
    mirror.load(chain.first, chain.etag);
    const before = mirror.toSnapshot();
    expect(() =>
      mirror.apply({
        ...link,
        changes: [first, { ...second, item: "unknown" }],
      }),
    ).toThrow(/unknown, which the copy does not hold/);
    expect(mirror.toSnapshot()).toEqual(before);
    expect(mirror.cursor).toBe(link.from);

    const added = {
      ...link,
      changes: [
        { id: 1, item: "new", field: "name", value: "New item" },
        { ...second, item: "new" },
      ],
    } as LatestPricesLink;
    expect(mirror.apply(added)).toBe(true);
    expect(mirror.item("new")?.name).toBe("New item");
  });

  it("syncs over HTTP page by page and takes a new snapshot on a reset", async () => {
    const links = chain.links.all;
    const page = (from: number, to: number, complete: boolean) => ({
      json: {
        game: "cs2",
        since: links[from]?.from,
        head: links[to - 1]?.to,
        complete,
        retentionSeconds: 900,
        links: links.slice(from, to),
      },
    });
    const { client, mock } = setup([
      snapshotResponse(chain.first, links[0]?.from as string),
      page(0, 3, false),
      page(3, links.length, true),
      { status: 410, json: { success: false, error: { code: "FEED_RESET" } } },
      snapshotResponse(chain.last, lastLink(links).to),
      { json: { ...page(0, 0, true).json, links: [] } },
    ]);
    const mirror = client.prices.mirror({ game: "cs2" });

    const first = await mirror.sync();
    expect(first.snapshot).toBe(true);
    expect(first.links).toHaveLength(links.length);
    expect(comparable(mirror.toSnapshot())).toEqual(comparable(chain.last));
    expect(new URL(mock.calls[2]?.url ?? "").searchParams.get("since")).toBe(
      links[2]?.to,
    );

    const second = await mirror.sync();
    expect(second).toEqual({ snapshot: true, links: [] });
    expect(mirror.toSnapshot()).toEqual(chain.last);
    expect(mock.calls.map((call) => new URL(call.url).pathname)).toEqual([
      "/v2/prices/latest",
      "/v2/prices/latest/changes",
      "/v2/prices/latest/changes",
      "/v2/prices/latest/changes",
      "/v2/prices/latest",
      "/v2/prices/latest/changes",
    ]);
  });

  it("streams, resumes from the last link after a disconnect, and resets", async () => {
    vi.useFakeTimers();
    const links = chain.links.all as LatestPricesLink[];
    const [l0, l1, l2] = links as [
      LatestPricesLink,
      LatestPricesLink,
      LatestPricesLink,
    ];
    const { client, sockets, scripts } = setup([
      snapshotResponse(chain.first, l0.from),
      snapshotResponse(chain.last, lastLink(links).to),
    ]);
    const controller = new AbortController();
    const onLink = vi.fn();
    const onSnapshot = vi.fn();
    scripts.push(
      (socket) => {
        socket.send(hello(l0.from));
        socket.send(l0);
        socket.send(l1);
        socket.serverClose(4008);
      },
      (socket) => {
        socket.send(hello(l1.to));
        socket.send(l1);
        socket.send(l2);
        socket.send({ type: "reset", game: "cs2", reason: "chain_break" });
        socket.serverClose(4009);
      },
      (socket) => {
        socket.send(hello(lastLink(links).to));
        controller.abort();
      },
    );
    const mirror = client.prices.mirror({ game: "cs2" });
    const done = mirror.stream({
      signal: controller.signal,
      onLink,
      onSnapshot,
    });
    await vi.runAllTimersAsync();
    await expect(done).resolves.toBeUndefined();

    expect(sockets.map((socket) => socket.since)).toEqual([
      l0.from,
      l1.to,
      lastLink(links).to,
    ]);
    expect(sockets[0]?.url).toMatch(
      /^wss:\/\/pricing\.skinpricer\.com\/v2\/prices\/stream\?game=cs2&since=[0-9a-f]{32}$/,
    );
    expect(sockets[0]?.headers.Authorization).toBe("Bearer test-key");
    expect(sockets[2]?.closedWith).toBe(1000);
    expect(onLink.mock.calls.map(([link]) => link)).toEqual([l0, l1, l2]);
    expect(onSnapshot.mock.calls).toEqual([[null], ["chain_break"]]);
    expect(mirror.cursor).toBe(lastLink(links).to);
  });

  it("stops without connecting when onSnapshot aborts", async () => {
    const { client, sockets } = setup(
      snapshotResponse(chain.first, chain.links.all[0]?.from as string),
    );
    const controller = new AbortController();
    await expect(
      client.prices.mirror({ game: "cs2" }).stream({
        signal: controller.signal,
        onSnapshot: () => controller.abort(),
      }),
    ).resolves.toBeUndefined();
    expect(sockets).toHaveLength(0);
  });

  it("rejects when the key is no longer admitted", async () => {
    const { client, scripts } = setup(
      snapshotResponse(chain.first, chain.links.all[0]?.from as string),
    );
    scripts.push((socket) => socket.serverClose(4003));
    await expect(
      client.prices.mirror({ game: "cs2" }).stream(),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("gives up after the stream fails to open 10 times in a row", async () => {
    vi.useFakeTimers();
    const { client, sockets, scripts } = setup(
      snapshotResponse(chain.first, chain.links.all[0]?.from as string),
    );
    for (let i = 0; i < 10; i++) {
      scripts.push((socket) => socket.fail());
    }
    const done = client.prices
      .mirror({ game: "cs2" })
      .stream()
      .catch((caught: unknown) => caught);
    await vi.runAllTimersAsync();
    expect(await done).toBeInstanceOf(NetworkError);
    expect(sockets).toHaveLength(10);
  });

  it("retries a snapshot reload that fails after a reset", async () => {
    vi.useFakeTimers();
    const [l0] = chain.links.all as [LatestPricesLink];
    const { client, mock, sockets, scripts } = setup([
      snapshotResponse(chain.first, l0.from),
      { status: 503, headers: { "retry-after": "5" }, json: {} },
      snapshotResponse(chain.last, lastLink(chain.links.all).to),
    ]);
    const controller = new AbortController();
    const onSnapshot = vi.fn();
    scripts.push(
      (socket) => {
        socket.send(hello(l0.from));
        socket.send({ type: "reset", game: "cs2", reason: "chain_break" });
        socket.serverClose(4009);
      },
      (socket) => {
        socket.send(hello(lastLink(chain.links.all).to));
        controller.abort();
      },
    );
    const done = client.prices
      .mirror({ game: "cs2" })
      .stream({ signal: controller.signal, onSnapshot });
    await vi.advanceTimersByTimeAsync(4000);
    expect(mock.calls).toHaveLength(2);
    await vi.runAllTimersAsync();
    await expect(done).resolves.toBeUndefined();

    expect(mock.calls).toHaveLength(3);
    expect(onSnapshot.mock.calls).toEqual([[null], ["chain_break"]]);
    expect(sockets.map((socket) => socket.since)).toEqual([
      l0.from,
      lastLink(chain.links.all).to,
    ]);
  });

  it("gives up after the snapshot fails to load 10 times in a row", async () => {
    vi.useFakeTimers();
    const [l0] = chain.links.all as [LatestPricesLink];
    const { client, mock, sockets, scripts } = setup([
      snapshotResponse(chain.first, l0.from),
      { status: 503, json: { message: "rebuilding" } },
    ]);
    scripts.push((socket) => {
      socket.send({ type: "reset", game: "cs2", reason: "gap" });
      socket.serverClose(4009);
    });
    const done = client.prices
      .mirror({ game: "cs2" })
      .stream()
      .catch((caught: unknown) => caught);
    await vi.runAllTimersAsync();
    const error = await done;
    expect(error).toBeInstanceOf(ServerError);
    expect(error).toMatchObject({ message: "rebuilding" });
    expect(mock.calls).toHaveLength(11);
    expect(sockets).toHaveLength(1);
  });

  it("does not retry a snapshot the key may not load", async () => {
    const { client, mock } = setup({ status: 401, json: {} });
    await expect(
      client.prices.mirror({ game: "cs2" }).stream(),
    ).rejects.toBeInstanceOf(AuthenticationError);
    expect(mock.calls).toHaveLength(1);
  });

  it("accepts the global WebSocket type", () => {
    const accepts = (socket: WebSocket): WebSocketLike => socket;
    expect(accepts).toBeTypeOf("function");
  });
});
