import type { RequestOptions } from "../http/http-client";
import type {
  AllItemsResponse,
  ItemPriceListResponse,
  ItemSearchParams,
} from "../types/items";
import type { CurrentPriceResponse } from "../types/pricing";
import { paginate } from "./paginate";
import { BaseResource } from "./resource";

/** Item discovery / search. */
export class ItemSearchResource extends BaseResource {
  /** GET /v1/items — paginated item search with current pricing. */
  search(
    params: ItemSearchParams = {},
    options?: RequestOptions,
  ): Promise<ItemPriceListResponse> {
    return this.call<ItemPriceListResponse>(
      {
        method: "GET",
        path: "/items",
        query: {
          search: params.search,
          markets: params.markets,
          page: params.page,
          perPage: params.perPage,
        },
      },
      options,
    );
  }

  /** Async iterator over every matching item, walking pages. */
  async *searchEach(
    params: ItemSearchParams = {},
    options?: RequestOptions,
  ): AsyncGenerator<CurrentPriceResponse> {
    yield* paginate(params.page ?? 1, async (page) => {
      const res = await this.search({ ...params, page }, options);
      const next = res.pagination.nextPage;
      return {
        items: res.data,
        next: next !== null && next > page ? next : null,
      };
    });
  }
}

/** CS2 item discovery and full-catalog export. */
export class ItemsResource extends ItemSearchResource {
  /** GET /v1/items/all — every tracked item with latest prices (capped, unpaginated). */
  all(options?: RequestOptions): Promise<AllItemsResponse> {
    return this.call<AllItemsResponse>(
      { method: "GET", path: "/items/all" },
      options,
    );
  }
}
