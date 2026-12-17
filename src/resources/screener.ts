import type { RequestOptions } from "../http/http-client";
import type {
  ScreenerParams,
  ScreenerResponse,
  ScreenerRow,
} from "../types/screener";
import { paginate } from "./paginate";
import { BaseResource } from "./resource";

/** CS2 and Rust item screener. */
export class ScreenerResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /**
   * `GET /v2/screener`. Pro and Enterprise: one row per CS2 or Rust item with a
   * cash ask, rebuilt hourly, filtered and ranked by its sales, sell speed, price
   * moves, supply, risk and rent. Rust rows have sales, supply and risk only.
   */
  list(
    params: ScreenerParams,
    options?: RequestOptions,
  ): Promise<ScreenerResponse> {
    return this.call<ScreenerResponse>(
      { method: "GET", path: "/screener", query: { ...params } },
      options,
    );
  }

  /** Every row of `list()`, following `nextCursor`. */
  async *listEach(
    params: ScreenerParams,
    options?: RequestOptions,
  ): AsyncGenerator<ScreenerRow> {
    yield* paginate(params.cursor, async (cursor) => {
      const res = await this.list({ ...params, cursor }, options);
      const next = res.nextCursor;
      return { items: res.items, next: next === cursor ? null : next };
    });
  }
}
