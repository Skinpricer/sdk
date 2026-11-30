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
export class NbboResource<
  P extends NbboParams = NbboParams,
> extends BaseResource {
  /** `GET /v1/nbbo` — best bid/ask across markets. Pass `id` or `marketHashName`. */
  get(params: P, options?: RequestOptions): Promise<NbboResponse> {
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
