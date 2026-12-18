import type { RequestOptions } from "../http/http-client";
import type { AppliedStickerResponse } from "../types/stickers";
import { BaseResource } from "./resource";

/** CS2 stickers. Needs no key. */
export class StickersResource extends BaseResource {
  protected override readonly apiVersion = "v2";

  /**
   * `GET /v2/public/applied-stickers`. Copies seen with one CS2 sticker applied,
   * souvenir items apart, next to the loose sticker's cash listings. `sticker`
   * is a market hash name, with or without the `Sticker | ` prefix.
   */
  applied(
    sticker: string,
    options?: RequestOptions,
  ): Promise<AppliedStickerResponse> {
    return this.call<AppliedStickerResponse>(
      {
        method: "GET",
        authenticated: false,
        path: "/public/applied-stickers",
        query: { sticker },
      },
      options,
    );
  }
}
