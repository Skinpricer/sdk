import type { KnownMarket } from "./markets";
import type { Cents, IsoDateString } from "./shared";

/**
 * `phase` and `seed` select DMarket bids that require a Doppler phase or paint
 * seed. BUFF163 prices each Doppler and Gamma Doppler phase as its own item, so
 * on BUFF163 `phase` buckets are on the phase-named item, such as
 * `★ Karambit | Doppler (Factory New) - Phase 2`, not on the base item.
 */
export type AttributeType = "float" | "fade" | "tag" | "phase" | "seed";
export type AttributeAvgAskBasis = "listing_mean" | "lowest_ask" | "mixed";
export type AttributeGranularity = "10m" | "1h" | "1d";

export interface AttributeRangeDimension {
  min: number;
  max: number;
  minInclusive: boolean;
  maxInclusive: boolean;
}

export interface AttributeBucketDimensions {
  /** The required phase or source tag variant, when constrained. */
  variant: string | null;
  float: AttributeRangeDimension | null;
  fade: AttributeRangeDimension | null;
  pattern: number | null;
  finishCatalog: number | null;
  /** The required exact paint seed, when constrained. */
  paintSeed: number | null;
  charmTemplate: number | null;
  stickerScrape: number | null;
  sourceTagId: number | null;
  sourceTagName: string | null;
  nameTag: string | null;
}

export interface AttributePriceBucket {
  bucketId: string;
  bucketKey: string;
  sourceBucketId: string;
  bucketType: "attribute";
  attributeType: AttributeType;
  attributeTypes: AttributeType[];
  sourceItemId: string;
  dimensions: AttributeBucketDimensions;
  askCents: Cents | null;
  avgAskCents: Cents | null;
  medianAskCents: Cents | null;
  bidCents: Cents | null;
  askListingCount: number | null;
  /** For DMarket, the orders tied at the best price for these dimensions. Null when unknown. */
  bidOrderCount: number | null;
  sourceUpdatedAt: IsoDateString;
  collectedAt: IsoDateString;
  /** True when `sourceUpdatedAt` is more than 30 minutes old. */
  isStale: boolean;
}

export interface AttributePriceItem {
  canonicalItemId: string;
  marketHashName: string;
  market: string;
  buckets: AttributePriceBucket[];
}

export interface AttributeHistoryPoint {
  bucketStart: IsoDateString;
  openAskCents: Cents | null;
  highAskCents: Cents | null;
  lowAskCents: Cents | null;
  closeAskCents: Cents | null;
  avgAskCents: Cents | null;
  /** `listing_mean`: every observation had a listing mean. `lowest_ask`: none did. `mixed`: some did. Null when `avgAskCents` is null. */
  avgAskBasis: AttributeAvgAskBasis | null;
  closeBidCents: Cents | null;
  askListingCount: number | null;
  bidOrderCount: number | null;
  firstObservedAt: IsoDateString;
  lastObservedAt: IsoDateString;
}

export interface AttributeHistoryBucket {
  bucketId: string;
  bucketKey: string;
  sourceBucketId: string;
  bucketType: "attribute";
  attributeType: AttributeType;
  attributeTypes: AttributeType[];
  sourceItemId: string;
  dimensions: AttributeBucketDimensions;
  points: AttributeHistoryPoint[];
}

export interface AttributeHistoryItem {
  canonicalItemId: string;
  marketHashName: string;
  market: string;
  buckets: AttributeHistoryBucket[];
}

// --- Multi-market (/attribute-prices) ---

export interface AttributeLatestParams {
  canonicalItemId?: string;
  marketHashName?: string;
  /**
   * DMarket bids that require a phase or paint seed are returned only when
   * every dimension they require is listed, e.g. `["phase", "seed", "float"]`.
   */
  attributes?: AttributeType[];
  /** Max attribute buckets to return (1–1000). */
  limit?: number;
  /** Opaque pagination cursor from a previous `nextCursor`. */
  cursor?: string;
  /** Supported markets to include. */
  markets?: KnownMarket[];
}

export interface AttributeLatestResponse {
  bucketSchemaVersion: 1;
  markets: string[];
  currency: "USD";
  asOf: IsoDateString;
  items: AttributePriceItem[];
  nextCursor: string | null;
  sourceGaps: string[];
}

export interface AttributeHistoryParams {
  canonicalItemId?: string;
  marketHashName?: string;
  bucketId?: string;
  bucketIds?: string[];
  attributes?: AttributeType[];
  from?: Date | string;
  to?: Date | string;
  granularity?: AttributeGranularity;
  /** Max history points across all buckets (1–10000). */
  limit?: number;
  markets?: KnownMarket[];
}

export interface AttributeHistoryResponse {
  bucketSchemaVersion: 1;
  markets: string[];
  currency: "USD";
  granularity: AttributeGranularity;
  items: AttributeHistoryItem[];
  sourceGaps: string[];
}

// --- Buff163-specific (/markets/buff163) ---

export interface Buff163LatestParams {
  canonicalItemId?: string;
  /** Phase buckets are on the phase-named item, e.g. `★ Karambit | Doppler (Factory New) - Phase 2`. */
  marketHashName?: string;
  attributes?: AttributeType[];
  limit?: number;
  cursor?: string;
}

type CnyFen = number;

export interface Buff163AttributePriceBucket extends AttributePriceBucket {
  /** BUFF's goods_id for the item, the id in `buff.163.com/goods/<goods_id>`. */
  sourceItemId: string;
  /** `askCents` as BUFF quoted it, in CNY fen (1/100 yuan), before conversion. Null when none was recorded. */
  askOriginalPriceCents: number | null;
  /** Mean of BUFF's 10 lowest asks, or all asks if fewer are listed, in USD cents. Null without a valid mean on the latest listed ask. */
  avgAskCents: Cents | null;
  /** The same reading as `avgAskCents` in integer CNY fen before conversion. Null for USD-only readings or when there is no mean. */
  avgAskOriginalPriceCents: CnyFen | null;
  /** `bidCents` as BUFF quoted it, in CNY fen, before conversion. Null when none was recorded. */
  bidOriginalPriceCents: number | null;
  /** `CNY` when BUFF recorded an original ask, mean or bid. Otherwise null. */
  originalCurrency: string | null;
  /** BUFF's buy order count for the bucket, across all prices. Null when unknown. */
  bidOrderCount: number | null;
}

/** BUFF's row for the whole exterior, without a tag, float or fade range. A Doppler phase item uses its phase tag row. */
export interface Buff163ItemSummary {
  /** BUFF's goods_id for the item. */
  sourceItemId: string;
  /** Lowest ask over the whole exterior, with no fees added or removed. Null when nothing is listed. */
  askCents: Cents | null;
  /** `askCents` as BUFF quoted it, in CNY fen. */
  askOriginalPriceCents: number | null;
  /** Best buy order over the whole exterior. Null when there is none. */
  bidCents: Cents | null;
  /** `bidCents` as BUFF quoted it, in CNY fen. */
  bidOriginalPriceCents: number | null;
  /** Currency of the original prices, `CNY` for BUFF163. Null exactly when both original prices are null. */
  originalCurrency: string | null;
  /** BUFF's listing count for the whole exterior. 0 when nothing is listed, null when unknown. */
  askListingCount: number | null;
  /** BUFF's buy order count for the whole exterior, across all prices. 0 when there is none, null when unknown. */
  bidOrderCount: number | null;
  /** Start of the 10-minute bucket of the newest observation of either side. */
  sourceUpdatedAt: IsoDateString;
  /** True when `sourceUpdatedAt` is more than 30 minutes old. */
  isStale: boolean;
}

export interface Buff163AttributePriceItem extends AttributePriceItem {
  buckets: Buff163AttributePriceBucket[];
  /** Null when BUFF reported no whole-exterior row in the last 24 hours. */
  summary: Buff163ItemSummary | null;
}

export interface Buff163AttributeLatestResponse {
  bucketSchemaVersion: 1;
  market: "buff163";
  currency: "USD";
  asOf: IsoDateString;
  items: Buff163AttributePriceItem[];
  nextCursor: string | null;
  sourceGaps: string[];
}

export interface Buff163LatestAllParams {
  /** The `ETag` of a snapshot you hold. An unchanged snapshot returns null. */
  ifNoneMatch?: string;
}

export interface Buff163HistoryParams {
  canonicalItemId?: string;
  /** Phase buckets are on the phase-named item, e.g. `★ Karambit | Doppler (Factory New) - Phase 2`. */
  marketHashName?: string;
  bucketId?: string;
  bucketIds?: string[];
  attributes?: AttributeType[];
  from?: Date | string;
  to?: Date | string;
  granularity?: AttributeGranularity;
  limit?: number;
}

export interface Buff163AttributeHistoryResponse {
  bucketSchemaVersion: 1;
  market: "buff163";
  currency: "USD";
  granularity: AttributeGranularity;
  items: AttributeHistoryItem[];
  sourceGaps: string[];
}
