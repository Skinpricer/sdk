import type { RequestOptions } from "../http/http-client";
import type {
  GameNbboParams,
  NbboDepthParams,
  NbboDepthResponse,
  NbboParams,
  NbboResponse,
} from "../types/nbbo";
import { BaseResource } from "./resource";

function nbboQuery(params: GameNbboParams) {
  return {
    id: params.id,
    marketHashName: params.marketHashName,
    markets: params.markets,
    currency: params.currency,
  };
}

/** National Best Bid and Offer (top of book) and aggregated depth. */
export class NbboResource extends BaseResource {
  /** `GET /v1/nbbo` — best bid/ask across markets. Pass `id` or `marketHashName`. */
  get(params: NbboParams, options?: RequestOptions): Promise<NbboResponse> {
    return this.call<NbboResponse>(
      {
        method: "GET",
        path: "/nbbo",
        query: nbboQuery(params),
      },
      options,
    );
  }

  /** `GET /v1/nbbo/depth` — aggregated order-book depth per side. */
  depth(
    params: NbboDepthParams,
    options?: RequestOptions,
  ): Promise<NbboDepthResponse> {
    return this.call<NbboDepthResponse>(
      {
        method: "GET",
        path: "/nbbo/depth",
        query: {
          id: params.id,
          marketHashName: params.marketHashName,
          markets: params.markets,
          depth: params.depth,
        },
      },
      options,
    );
  }
}

/** Game-scoped NBBO, which adds `currency` to {@link get}. */
export class GameNbboResource extends NbboResource {
  override get(
    params: GameNbboParams,
    options?: RequestOptions,
  ): Promise<NbboResponse> {
    return super.get(params, options);
  }
}
