import type { RequestOptions } from "../http/http-client";
import { readNdjsonRows } from "../http/ndjson";
import type { ResponseMeta } from "../meta";
import type {
  CraftSale,
  CraftSalesParams,
  CraftSalesResponse,
  SalesCoverageParams,
  SalesCoverageResponse,
  SalesDailyFile,
  SalesDailyParams,
  SalesDailyRow,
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

/** Observed sales archive. */
export class SalesResource extends BaseResource {
  protected override readonly apiVersion = "v2";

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
