import type { RequestOptions } from "../http/http-client";
import type {
  FloatPremiumBandsParams,
  FloatPremiumBandsResponse,
  FloatPremiumEstimateParams,
  FloatPremiumEstimateResponse,
} from "../types/float-premium";
import { BaseResource } from "./resource";

export class FloatPremiumResource extends BaseResource {
  /** GET /v1/float-premium */
  get(
    params: FloatPremiumEstimateParams,
    options?: RequestOptions,
  ): Promise<FloatPremiumEstimateResponse> {
    return this.call<FloatPremiumEstimateResponse>(
      {
        method: "GET",
        path: "/float-premium",
        query: {
          marketHashName: params.marketHashName,
          float: params.float,
          phase: params.phase,
          market: params.market,
        },
      },
      options,
    );
  }

  /** GET /v1/float-premium/bands */
  bands(
    params: FloatPremiumBandsParams,
    options?: RequestOptions,
  ): Promise<FloatPremiumBandsResponse> {
    return this.call<FloatPremiumBandsResponse>(
      {
        method: "GET",
        path: "/float-premium/bands",
        query: {
          marketHashName: params.marketHashName,
          phase: params.phase,
        },
      },
      options,
    );
  }
}
