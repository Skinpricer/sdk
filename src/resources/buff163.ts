import type { RequestOptions } from "../http/http-client";
import type {
  Buff163AttributeHistoryResponse,
  Buff163AttributeLatestResponse,
  Buff163AttributePriceItem,
  Buff163HistoryParams,
  Buff163LatestAllParams,
  Buff163LatestParams,
} from "../types/attribute-prices";
import { paginate } from "./paginate";
import { BaseResource, type Unconditional } from "./resource";

/** Buff163-specific attribute bucket prices. */
export class Buff163Resource extends BaseResource {
  /** GET /v1/markets/buff163/latest — latest Buff163 attribute buckets. */
  latest(
    params: Buff163LatestParams = {},
    options?: RequestOptions,
  ): Promise<Buff163AttributeLatestResponse> {
    return this.call<Buff163AttributeLatestResponse>(
      {
        method: "GET",
        path: "/markets/buff163/latest",
        query: {
          canonicalItemId: params.canonicalItemId,
          marketHashName: params.marketHashName,
          attributes: params.attributes,
          limit: params.limit,
          cursor: params.cursor,
        },
      },
      options,
    );
  }

  /**
   * GET /v1/markets/buff163/latest/all — every item and bucket of `latest()`
   * with `attributes` float, fade, tag and phase, in one response with a null
   * `nextCursor`. Rebuilt at most every 3 minutes; `asOf` is when the first
   * part of the snapshot was read. About 60 MB of JSON, under 3 MB gzipped.
   */
  latestAll(
    params?: Unconditional<Buff163LatestAllParams>,
    options?: RequestOptions,
  ): Promise<Buff163AttributeLatestResponse>;
  /** A matching conditional ETag returns null. */
  latestAll(
    params: Buff163LatestAllParams,
    options?: RequestOptions,
  ): Promise<Buff163AttributeLatestResponse | null>;
  latestAll(
    params: Buff163LatestAllParams = {},
    options?: RequestOptions,
  ): Promise<Buff163AttributeLatestResponse | null> {
    return this.call(
      {
        method: "GET",
        path: "/markets/buff163/latest/all",
        ifNoneMatch: params.ifNoneMatch,
      },
      options,
    );
  }

  /** GET /v1/markets/buff163/history — OHLC Buff163 attribute bucket history. */
  history(
    params: Buff163HistoryParams = {},
    options?: RequestOptions,
  ): Promise<Buff163AttributeHistoryResponse> {
    return this.call<Buff163AttributeHistoryResponse>(
      {
        method: "GET",
        path: "/markets/buff163/history",
        query: {
          canonicalItemId: params.canonicalItemId,
          marketHashName: params.marketHashName,
          bucketId: params.bucketId,
          bucketIds: params.bucketIds,
          attributes: params.attributes,
          from: params.from,
          to: params.to,
          granularity: params.granularity,
          limit: params.limit,
        },
      },
      options,
    );
  }

  /** Async iterator over every latest Buff163 attribute item, following `nextCursor`. */
  async *latestEach(
    params: Buff163LatestParams = {},
    options?: RequestOptions,
  ): AsyncGenerator<Buff163AttributePriceItem> {
    yield* paginate(params.cursor, async (cursor) => {
      const res = await this.latest({ ...params, cursor }, options);
      const next = res.nextCursor;
      return { items: res.items, next: next === cursor ? null : next };
    });
  }
}
