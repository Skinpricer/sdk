import type { RequestOptions } from "../http/http-client";
import type { QueryParams } from "../http/query";
import { readNdjsonRows } from "../http/ndjson";
import type { WebSocketLike } from "../http/types";
import { LatestPricesMirror } from "../latest-prices-mirror";
import type { ResponseMeta } from "../meta";
import type { Game } from "../types/games";
import type {
  LatestPricesChangesParams,
  LatestPricesChangesResponse,
  LatestPricesFeedFilter,
  LatestPricesParams,
  LatestPricesResponse,
  OutOfStockParams,
  OutOfStockResponse,
  PricesDailyDaysParams,
  PricesDailyDaysResponse,
  PricesDailyFile,
  PricesDailyParams,
  PricesDailyRow,
  PricesRollingFile,
  PricesRollingParams,
  PricesRollingRow,
} from "../types/prices";
import { BaseResource, type Unconditional } from "./resource";

async function readPricesRollingFile(
  response: Response,
  meta: ResponseMeta,
  signal: AbortSignal,
): Promise<PricesRollingFile> {
  const rows = await readNdjsonRows<PricesRollingRow>(
    response,
    meta,
    signal,
    "rolling statistics file",
  );
  return {
    etag: meta.headers.get("etag"),
    windowEnd: meta.headers.get("x-rolling-window-end"),
    receivedThrough: meta.headers.get("x-rolling-received-through"),
    rows,
  };
}

async function readPricesDailyFile(
  response: Response,
  meta: ResponseMeta,
  signal: AbortSignal,
): Promise<PricesDailyFile> {
  const rows = await readNdjsonRows<PricesDailyRow>(
    response,
    meta,
    signal,
    "daily closing quotes file",
  );
  const etag = meta.headers.get("etag");
  return {
    etag,
    version: etag?.replace(/^(W\/)?"(.*)"$/, "$2") ?? null,
    final: meta.headers.get("x-prices-final") === "true",
    rows,
  };
}

function feedQuery(params: LatestPricesChangesParams): QueryParams {
  return {
    game: params.game,
    since: params.since,
    markets: params.markets,
    items: params.items,
    sides: params.sides,
    best: params.best,
  };
}

/** All-item price snapshots and their change feed. */
export class PricesResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /** `GET /v2/prices/latest`. Enterprise: every item of one game with each market's ask and bid. */
  latestAll(
    params: Unconditional<LatestPricesParams>,
    options?: RequestOptions,
  ): Promise<LatestPricesResponse>;
  /** A matching conditional ETag returns null. */
  latestAll(
    params: LatestPricesParams,
    options?: RequestOptions,
  ): Promise<LatestPricesResponse | null>;
  latestAll(
    params: LatestPricesParams,
    options?: RequestOptions,
  ): Promise<LatestPricesResponse | null> {
    return this.call(
      {
        method: "GET",
        path: "/prices/latest",
        query: {
          game: params.game,
          currency: params.currency,
          include: params.include,
        },
        ifNoneMatch: params.ifNoneMatch,
      },
      options,
    );
  }

  /**
   * `GET /v2/prices/out-of-stock`. Every paid plan: the items with no live ask
   * on any market, with their live bids and their last known ask and sale.
   * Rebuilt about every 10 minutes.
   */
  outOfStock(
    params: OutOfStockParams,
    options?: RequestOptions,
  ): Promise<OutOfStockResponse> {
    return this.call(
      {
        method: "GET",
        path: "/prices/out-of-stock",
        query: {
          game: params.game,
          limit: params.limit,
          offset: params.offset,
        },
      },
      options,
    );
  }

  /**
   * `GET /v2/prices/rolling`. Pro and Enterprise: every item's 7 to 90-day
   * ask medians and 7 to 365-day sale medians per market, downloaded and
   * decompressed.
   */
  rolling(
    params: Unconditional<PricesRollingParams>,
    options?: RequestOptions,
  ): Promise<PricesRollingFile>;
  /** A matching conditional ETag returns null. */
  rolling(
    params: PricesRollingParams,
    options?: RequestOptions,
  ): Promise<PricesRollingFile | null>;
  rolling(
    params: PricesRollingParams,
    options?: RequestOptions,
  ): Promise<PricesRollingFile | null> {
    return this.call<PricesRollingFile | null>(
      {
        method: "GET",
        path: "/prices/rolling",
        query: { game: params.game },
        ifNoneMatch: params.ifNoneMatch,
      },
      options,
      readPricesRollingFile,
    );
  }

  /**
   * `GET /v2/prices/daily`. Pro and Enterprise: every item's lowest and
   * closing ask and highest and closing bid on every market for one closed
   * UTC day, downloaded and decompressed.
   */
  daily(
    params: Unconditional<PricesDailyParams>,
    options?: RequestOptions,
  ): Promise<PricesDailyFile>;
  /** A matching conditional ETag returns null. */
  daily(
    params: PricesDailyParams,
    options?: RequestOptions,
  ): Promise<PricesDailyFile | null>;
  daily(
    params: PricesDailyParams,
    options?: RequestOptions,
  ): Promise<PricesDailyFile | null> {
    return this.call<PricesDailyFile | null>(
      {
        method: "GET",
        path: "/prices/daily",
        query: { game: params.game, date: params.date },
        ifNoneMatch: params.ifNoneMatch,
      },
      options,
      readPricesDailyFile,
    );
  }

  /**
   * `GET /v2/prices/daily/days`. Pro and Enterprise: the days `daily()`
   * serves, oldest first, with each file's version and market coverage.
   */
  dailyDays(
    params: Unconditional<PricesDailyDaysParams>,
    options?: RequestOptions,
  ): Promise<PricesDailyDaysResponse>;
  /** A matching conditional ETag returns null. */
  dailyDays(
    params: PricesDailyDaysParams,
    options?: RequestOptions,
  ): Promise<PricesDailyDaysResponse | null>;
  dailyDays(
    params: PricesDailyDaysParams,
    options?: RequestOptions,
  ): Promise<PricesDailyDaysResponse | null> {
    return this.call(
      {
        method: "GET",
        path: "/prices/daily/days",
        query: { game: params.game, from: params.from, to: params.to },
        ifNoneMatch: params.ifNoneMatch,
      },
      options,
    );
  }

  /**
   * `GET /v2/prices/latest/changes`: up to 20 links after `since`. A cursor
   * that can no longer be resumed is an `APIError` with status 410 and code
   * `FEED_RESET`; take a new snapshot then.
   */
  changes(
    params: LatestPricesChangesParams,
    options?: RequestOptions,
  ): Promise<LatestPricesChangesResponse> {
    return this.call(
      {
        method: "GET",
        path: "/prices/latest/changes",
        query: feedQuery(params),
      },
      options,
    );
  }

  /**
   * Opens the WebSocket at `/v2/prices/stream`. It sends one `hello`, then a
   * `link` message per published snapshot, or a `reset` before closing with
   * code 4009; each parses as a `LatestPricesStreamMessage`.
   * {@link mirror} handles the protocol.
   */
  stream(params: LatestPricesChangesParams): WebSocketLike {
    return this.openWebSocket({
      method: "GET",
      path: "/prices/stream",
      query: feedQuery(params),
    });
  }

  /** A local copy of the snapshot that the change feed keeps current. */
  mirror(params: { game: Game } & LatestPricesFeedFilter): LatestPricesMirror {
    return new LatestPricesMirror(this, params);
  }
}
