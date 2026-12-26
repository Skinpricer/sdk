import type { RequestOptions } from "../http/http-client";
import type { PopulationResponse } from "../types/population";
import { BaseResource } from "./resource";

/** CS2 copy populations. Needs no key. */
export class PopulationResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /**
   * `GET /v2/public/population`. The CS2 copies seen of a skin, per market
   * hash name, split by Doppler phase, pattern class, blue share and 0.01
   * float band. `item` is a market hash name, which counts that name alone,
   * or a finish such as `★ Karambit | Doppler`, which counts every exterior,
   * StatTrak and Souvenir name of it.
   */
  get(item: string, options?: RequestOptions): Promise<PopulationResponse> {
    return this.call<PopulationResponse>(
      {
        method: "GET",
        authenticated: false,
        path: "/public/population",
        query: { item },
      },
      options,
    );
  }
}
