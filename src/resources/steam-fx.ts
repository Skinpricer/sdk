import type { RequestOptions } from "../http/http-client";
import type {
  SteamFxCurrentResponse,
  SteamFxHistoryParams,
  SteamFxHistoryResponse,
} from "../types/steam-fx";
import { BaseResource } from "./resource";

/** The exchange rates Steam converts Community Market prices at. Needs no key. */
export class SteamFxResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /**
   * `GET /v2/public/fx/steam`. The rate set Steam uses now for its 39 wallet
   * currencies, per 1 USD, with the range Steam's exact rate lies in. Throws
   * `NotFoundError` (`STEAM_FX_NOT_FOUND`) before the first set is recorded.
   */
  current(options?: RequestOptions): Promise<SteamFxCurrentResponse> {
    return this.call<SteamFxCurrentResponse>(
      { method: "GET", authenticated: false, path: "/public/fx/steam" },
      options,
    );
  }

  /**
   * `GET /v2/public/fx/steam/history`. Every rate set Steam used over a
   * range, oldest first, starting with the one in effect at `from`.
   */
  history(
    params: SteamFxHistoryParams = {},
    options?: RequestOptions,
  ): Promise<SteamFxHistoryResponse> {
    return this.call<SteamFxHistoryResponse>(
      {
        method: "GET",
        authenticated: false,
        path: "/public/fx/steam/history",
        query: { from: params.from, to: params.to },
      },
      options,
    );
  }
}
