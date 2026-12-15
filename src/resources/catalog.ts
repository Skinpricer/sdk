import type { RequestOptions } from "../http/http-client";
import { encodePathSegment } from "../utils/url";
import type { CatalogItemParams, CatalogItemResponse } from "../types/catalog";
import { BaseResource } from "./resource";

/** CS2 catalog items. Needs no key. */
export class CatalogResource extends BaseResource {
  /** `GET /v1/catalog/items/:id`. */
  get(
    id: string,
    params: CatalogItemParams = {},
    options?: RequestOptions,
  ): Promise<CatalogItemResponse> {
    return this.item(
      `/catalog/items/${encodePathSegment(id)}`,
      params,
      options,
    );
  }

  /** `GET /v1/catalog/items/by-slug/:slug`. */
  getBySlug(
    slug: string,
    params: CatalogItemParams = {},
    options?: RequestOptions,
  ): Promise<CatalogItemResponse> {
    return this.item(
      `/catalog/items/by-slug/${encodePathSegment(slug)}`,
      params,
      options,
    );
  }

  private item(
    path: string,
    params: CatalogItemParams,
    options?: RequestOptions,
  ): Promise<CatalogItemResponse> {
    return this.call<CatalogItemResponse>(
      {
        method: "GET",
        authenticated: false,
        path,
        query: { lang: params.lang, paintSeed: params.paintSeed },
        baseUrl: this.http.publicBaseUrl,
      },
      options,
    );
  }
}
