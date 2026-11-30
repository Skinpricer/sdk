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
  PricesRollingFile,
  PricesRollingParams,
  PricesRollingRow,
} from "../types/prices";
import type { Currency } from "../types/shared";
import { BaseResource } from "./resource";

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
  /** `GET /v2/prices/latest`. Enterprise: every item of one game with each market's ask and bid. */
  latestAll(
    params: {
      game: Game;
      currency?: Currency;
      include?: "priceLevels";
      ifNoneMatch?: undefined;
    },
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
        baseUrl: this.http.versionedBaseUrl("v2"),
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
   * `GET /v2/prices/rolling`. Pro and Enterprise: every item's 7 to 90-day
   * ask medians and 7 to 365-day sale medians per market, downloaded and
   * decompressed.
   */
  rolling(
    params: { game: Game; ifNoneMatch?: undefined },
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
        baseUrl: this.http.versionedBaseUrl("v2"),
        query: { game: params.game },
        ifNoneMatch: params.ifNoneMatch,
      },
      options,
      readPricesRollingFile,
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
        baseUrl: this.http.versionedBaseUrl("v2"),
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
    return this.http.openWebSocket({
      method: "GET",
      path: "/prices/stream",
      baseUrl: this.http.versionedBaseUrl("v2"),
      query: feedQuery(params),
    });
  }

  /** A local copy of the snapshot that the change feed keeps current. */
  mirror(params: { game: Game } & LatestPricesFeedFilter): LatestPricesMirror {
    return new LatestPricesMirror(this, params);
  }
}
