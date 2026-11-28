import type { RequestOptions } from "../http/http-client";
import { readNdjsonRows } from "../http/ndjson";
import type { ResponseMeta } from "../meta";
import type { Game } from "../types/games";
import type {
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

/** All-item price snapshots. */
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
}
