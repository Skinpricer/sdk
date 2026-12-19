import type { RequestOptions } from "../http/http-client";
import type {
  AuctionResultsResponse,
  AuctionsEndingParams,
  AuctionsEndingResponse,
} from "../types/auctions";
import { BaseResource } from "./resource";

/** CS2 auctions on CSFloat. */
export class AuctionsResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /**
   * `GET /v2/auctions/ending`. Live CSFloat auctions ending within `hours`
   * (at most 24), soonest first, each with an estimate of what the copy should
   * fetch.
   */
  ending(
    params: AuctionsEndingParams = {},
    options?: RequestOptions,
  ): Promise<AuctionsEndingResponse> {
    return this.call<AuctionsEndingResponse>(
      {
        method: "GET",
        path: "/auctions/ending",
        query: {
          hours: params.hours,
          item: params.item,
          minPriceCents: params.minPriceCents,
          maxPriceCents: params.maxPriceCents,
          phase: params.phase,
          patternClass: params.patternClass,
          maxFloatRank: params.maxFloatRank,
          craftTag: params.craftTag,
          limit: params.limit,
        },
      },
      options,
    );
  }

  /**
   * `GET /v2/auctions/results`. One item's CSFloat auction sales over the last
   * 60 closed days, each against the item's CSFloat buy-now median over the 7
   * days before the sale. `item` is an exact market hash name, without a
   * Doppler phase.
   */
  results(
    item: string,
    options?: RequestOptions,
  ): Promise<AuctionResultsResponse> {
    return this.call<AuctionResultsResponse>(
      { method: "GET", path: "/auctions/results", query: { item } },
      options,
    );
  }
}
