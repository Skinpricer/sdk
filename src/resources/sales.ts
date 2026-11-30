import type { RequestOptions } from "../http/http-client";
import { readNdjsonRows } from "../http/ndjson";
import type { ResponseMeta } from "../meta";
import type {
  SalesDailyFile,
  SalesDailyParams,
  SalesDailyRow,
} from "../types/sales";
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

/** Observed sales archive files. */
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
}
