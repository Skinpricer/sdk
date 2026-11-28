import type { RequestOptions } from "../http/http-client";
import type {
  CurrentPriceParams,
  CurrentPriceResponse,
  GameCurrentPriceParams,
  PricingListingsParams,
  PricingListingsResponse,
} from "../types/pricing";
import { encodePathSegment } from "../utils/url";
import { BaseResource } from "./resource";

function currentPriceQuery(params: GameCurrentPriceParams) {
  return { markets: params.markets, currency: params.currency };
}

/** Current cross-market pricing for a single item. */
export class PricingResource extends BaseResource {
  /** `GET /v1/pricing/:marketHashName` — full cross-market pricing snapshot. */
  get(
    marketHashName: string,
    params: CurrentPriceParams = {},
    options?: RequestOptions,
  ): Promise<CurrentPriceResponse> {
    return this.call<CurrentPriceResponse>(
      {
        method: "GET",
        path: `/pricing/${encodePathSegment(marketHashName)}`,
        query: currentPriceQuery(params),
      },
      options,
    );
  }

  /** `GET /v1/pricing/:marketHashName/listings` — individual listing samples. */
  listings(
    marketHashName: string,
    params: PricingListingsParams = {},
    options?: RequestOptions,
  ): Promise<PricingListingsResponse> {
    return this.call<PricingListingsResponse>(
      {
        method: "GET",
        path: `/pricing/${encodePathSegment(marketHashName)}/listings`,
        query: { limit: params.limit, markets: params.markets },
      },
      options,
    );
  }
}

/** Game-scoped pricing, which adds `currency` to {@link get}. */
export class GamePricingResource extends PricingResource {
  override get(
    marketHashName: string,
    params: GameCurrentPriceParams = {},
    options?: RequestOptions,
  ): Promise<CurrentPriceResponse> {
    return super.get(marketHashName, params, options);
  }
}
