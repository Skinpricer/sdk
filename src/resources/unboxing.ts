import type { RequestOptions } from "../http/http-client";
import type {
  UnboxingIndexSnapshot,
  UnboxingParams,
  UnboxingRarePullRanking,
  UnboxingRarePullsParams,
  UnboxingSimulateParams,
  UnboxingSimulationResponse,
  UnboxingSummary,
  UnboxingValuation,
} from "../types/unboxing";
import { encodePathSegment } from "../utils/url";
import { BaseResource } from "./resource";

/**
 * CS2 container unboxing EV, with the odds and value of the rare pulls. `id`
 * is a container id, canonical item id or catalog slug.
 */
export class UnboxingResource extends BaseResource {
  /** `GET /v1/containers/{id}/unboxing-ev`. */
  valuation(
    id: string,
    params: UnboxingParams = {},
    options?: RequestOptions,
  ): Promise<UnboxingValuation> {
    return this.container<UnboxingValuation>(
      id,
      "unboxing-ev",
      params,
      options,
    );
  }

  /** `GET /v1/containers/{id}/nav`. The same response as `valuation()`. */
  nav(
    id: string,
    params: UnboxingParams = {},
    options?: RequestOptions,
  ): Promise<UnboxingValuation> {
    return this.container<UnboxingValuation>(id, "nav", params, options);
  }

  /** `GET /v1/containers/{id}/simulate`. `n` independent single openings. */
  simulate(
    id: string,
    params: UnboxingSimulateParams = {},
    options?: RequestOptions,
  ): Promise<UnboxingSimulationResponse> {
    return this.container<UnboxingSimulationResponse>(
      id,
      "simulate",
      params,
      options,
    );
  }

  /** `GET /v1/index/unboxing-ev`. */
  index(options?: RequestOptions): Promise<UnboxingIndexSnapshot> {
    return this.call<UnboxingIndexSnapshot>(
      { method: "GET", path: "/index/unboxing-ev" },
      options,
    );
  }

  /** `GET /v1/index/unboxing-rare-pulls`. Containers ranked by their rare pulls. */
  rarePulls(
    params: UnboxingRarePullsParams = {},
    options?: RequestOptions,
  ): Promise<UnboxingRarePullRanking> {
    return this.call<UnboxingRarePullRanking>(
      {
        method: "GET",
        path: "/index/unboxing-rare-pulls",
        query: { minValueCents: params.minValueCents, sort: params.sort },
      },
      options,
    );
  }

  /** `GET /v1/public/containers/{id}/unboxing-summary`. Needs no key. */
  summary(id: string, options?: RequestOptions): Promise<UnboxingSummary> {
    return this.call<UnboxingSummary>(
      {
        method: "GET",
        authenticated: false,
        path: `/public/containers/${encodePathSegment(id)}/unboxing-summary`,
      },
      options,
    );
  }

  private container<T>(
    id: string,
    route: string,
    params: UnboxingSimulateParams,
    options?: RequestOptions,
  ): Promise<T> {
    return this.call<T>(
      {
        method: "GET",
        path: `/containers/${encodePathSegment(id)}/${route}`,
        query: {
          keyCostCents: params.keyCostCents,
          n: params.n,
          seed: params.seed,
        },
      },
      options,
    );
  }
}
