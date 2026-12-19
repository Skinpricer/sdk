import type { RequestOptions } from "../http/http-client";
import type {
  AppliedStickerResponse,
  StickerScrapeResponse,
} from "../types/stickers";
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

  /**
   * `GET /v2/public/sticker-scrape`. What a scraped CS2 sticker keeps of its
   * value, by scrape band and the loose sticker's price band, fitted from
   * sales of skins with stickers. Listing `stickerValue` takes each slot's
   * `scrapeFactor` from it.
   */
  scrape(options?: RequestOptions): Promise<StickerScrapeResponse> {
    return this.call<StickerScrapeResponse>(
      {
        method: "GET",
        authenticated: false,
        path: "/public/sticker-scrape",
      },
      options,
    );
  }
}
