import { ParseError } from "../errors/network-errors";
import type { RequestOptions } from "../http/http-client";
import { readNdjsonRows } from "../http/ndjson";
import type { ResponseMeta } from "../meta";
import { streamSales, type SalesStreamOptions } from "../sales-stream";
import type {
  CraftSale,
  CraftSalesParams,
  CraftSalesResponse,
  SalesCoverageParams,
  SalesCoverageResponse,
  SalesDailyFile,
  SalesDailyParams,
  SalesDailyRow,
  SalesStreamChangesParams,
  SalesStreamChangesResponse,
  SalesStreamParams,
} from "../types/sales";
import { paginate } from "./paginate";
import { BaseResource, type Unconditional } from "./resource";

async function readSalesDailyFile(
  response: Response,
  meta: ResponseMeta,
  signal: AbortSignal,
): Promise<SalesDailyFile> {
  const rows = await readNdjsonRows<SalesDailyRow>(
    response,
    meta,
    signal,
    "daily sales file",
  );
  return {
    etag: meta.headers.get("etag"),
    final: meta.headers.get("x-sales-final") === "true",
    receivedThrough: meta.headers.get("x-sales-received-through"),
    rows,
  };
}

function streamQuery(params: SalesStreamParams) {
  return {
    game: params.game,
    after: params.after,
    markets: params.markets,
    lanes: params.lanes,
    minPriceCents: params.minPriceCents,
  };
}

/** Live and archived sales. */
export class SalesResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /**
   * One page of `GET /v2/sales/stream/changes`. An expired cursor raises an
   * `APIError` with status 410 and code `SALES_STREAM_RESET`.
   */
  changes(
    params: SalesStreamChangesParams,
    options?: RequestOptions,
  ): Promise<SalesStreamChangesResponse> {
    return this.call(
      {
        method: "GET",
        path: "/sales/stream/changes",
        query: { ...streamQuery(params), limit: params.limit },
      },
      options,
    );
  }

  /** Yields pages until caught up. Save each page's cursor even when no sales match. */
  async *poll(
    params: SalesStreamChangesParams,
    options?: RequestOptions,
  ): AsyncGenerator<SalesStreamChangesResponse> {
    let after = params.after;
    for (;;) {
      const page = await this.changes({ ...params, after }, options);
      const { complete, cursor } = page;
      if (
        typeof cursor !== "string" ||
        !cursor ||
        (!complete && cursor === after)
      ) {
        throw new ParseError("The sales page has no usable cursor.");
      }
      yield page;
      if (complete) return;
      after = cursor;
    }
  }

  /**
   * Follows `/v2/sales/stream` until aborted (Pro and Enterprise). Resumes
   * after a disconnect and starts with new sales after a reset.
   */
  stream(
    params: SalesStreamParams,
    options: SalesStreamOptions,
  ): Promise<void> {
    return streamSales(params, options, (after) =>
      this.openWebSocket({
        method: "GET",
        path: "/sales/stream",
        query: { ...streamQuery(params), after },
      }),
    );
  }

  /**
   * `GET /v2/sales/daily`. Pro and Enterprise: every item's observed sales
   * for one closed UTC day, downloaded and decompressed.
   */
  daily(
    params: Unconditional<SalesDailyParams>,
    options?: RequestOptions,
  ): Promise<SalesDailyFile>;
  /** A matching conditional ETag returns null. */
  daily(
    params: SalesDailyParams,
    options?: RequestOptions,
  ): Promise<SalesDailyFile | null>;
  daily(
    params: SalesDailyParams,
    options?: RequestOptions,
  ): Promise<SalesDailyFile | null> {
    return this.call<SalesDailyFile | null>(
      {
        method: "GET",
        path: "/sales/daily",
        query: { game: params.game, date: params.date },
        ifNoneMatch: params.ifNoneMatch,
      },
      options,
      readSalesDailyFile,
    );
  }

  /**
   * `GET /v2/sales/coverage`. Pro and Enterprise: what the sale archive holds
   * for one item on each market, by source lane.
   */
  coverage(
    params: SalesCoverageParams,
    options?: RequestOptions,
  ): Promise<SalesCoverageResponse> {
    return this.call<SalesCoverageResponse>(
      {
        method: "GET",
        path: "/sales/coverage",
        query: {
          game: params.game,
          id: params.id,
          slug: params.slug,
          marketHashName: params.marketHashName,
          markets: params.markets,
          from: params.from,
          to: params.to,
          receivedThrough: params.receivedThrough,
        },
      },
      options,
    );
  }

  /**
   * `GET /v2/sales/crafts`. Pro and Enterprise: archived CS2 sales on CSFloat
   * and DMarket that carry a sticker or craft tag, across items, newest first.
   */
  crafts(
    params: CraftSalesParams,
    options?: RequestOptions,
  ): Promise<CraftSalesResponse> {
    return this.call<CraftSalesResponse>(
      {
        method: "GET",
        path: "/sales/crafts",
        query: {
          sticker: params.sticker,
          craftTag: params.craftTag,
          slots: params.slots,
          weapon: params.weapon,
          marketHashName: params.marketHashName,
          markets: params.markets,
          from: params.from,
          to: params.to,
          limit: params.limit,
          cursor: params.cursor,
        },
      },
      options,
    );
  }

  /** Every sale of `crafts()`, following `nextCursor`. */
  async *craftsEach(
    params: CraftSalesParams,
    options?: RequestOptions,
  ): AsyncGenerator<CraftSale> {
    yield* paginate(params.cursor, async (cursor) => {
      const res = await this.crafts({ ...params, cursor }, options);
      const next = res.nextCursor;
      return { items: res.sales, next: next === cursor ? null : next };
    });
  }
}
