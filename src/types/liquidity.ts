import type { Game } from "./games";
import type { Cents, IsoDateString } from "./shared";

// Liquidity & expected time-to-sell types (`/v1/liquidity/*`). Prices are USD cents.

export const LIQUIDITY_BADGES = [
  "EXTREMELY_LIQUID",
  "VERY_LIQUID",
  "LIQUID",
  "ILLIQUID",
  "VERY_ILLIQUID",
  "EXTREMELY_ILLIQUID",
  "UNTRADED",
  "INSUFFICIENT_DATA",
] as const;
export type LiquidityBadge = (typeof LIQUIDITY_BADGES)[number];

export const LIQUIDITY_CONFIDENCE = [
  "HIGH",
  "MEDIUM",
  "LOW",
  "CRITICAL",
] as const;
export type LiquidityConfidence = (typeof LIQUIDITY_CONFIDENCE)[number];

export type LiquidityCoverage = "full" | "partial" | "none";

/** What a market pays the seller: `cash` (withdrawable), `wallet` (Steam Wallet funds), `bot_rate` (credit at the venue's own rate) or `unknown`. */
export type LiquidityPayout = "cash" | "wallet" | "bot_rate" | "unknown";

/** Lowercase label form of the badge; `UNTRADED` maps to `"unknown"`, no `"moderate"` tier. */
export const LIQUIDITY_LABELS = [
  "extremely_liquid",
  "very_liquid",
  "liquid",
  "illiquid",
  "very_illiquid",
  "extremely_illiquid",
  "unknown",
] as const;
export type LiquidityLabel = (typeof LIQUIDITY_LABELS)[number];

export const SUPPORTED_LIQUIDITY_MARKETS = [
  "skinport",
  "marketcsgo",
  "dmarket",
  "steamcommunity",
  "csfloat",
] as const;
export type SupportedLiquidityMarket =
  (typeof SUPPORTED_LIQUIDITY_MARKETS)[number];

export const SUPPORTED_RUST_LIQUIDITY_MARKETS = ["rusttm", "skinport"] as const;
export type SupportedRustLiquidityMarket =
  (typeof SUPPORTED_RUST_LIQUIDITY_MARKETS)[number];
export type LiquidityMarketForGame<G extends Game> = G extends "rust"
  ? SupportedRustLiquidityMarket
  : SupportedLiquidityMarket;

export interface LiquidityParams<
  Market extends string = SupportedLiquidityMarket,
> {
  /** Hypothetical ask (USD cents) to estimate against; defaults to the best ask. */
  askPrice?: Cents;
  market?: Market;
}

/** Per-market row; every metric is null when that market has no data. */
export interface LiquidityMarketMetric {
  market: string;
  salesPerDay: number | null;
  activeListings: number | null;
  bestAskUsdCents: Cents | null;
  medianTimeToSellHours: number | null;
  p90TimeToSellHours: number | null;
  salesDataAgeMinutes: number | null;
  listingsDataAgeMinutes: number | null;
}

export type BuyOrderEstimateMarket = "dmarket" | "steamcommunity" | "csfloat";

/** `estimate`: DMarket labels buy-order fills. `upper_bound`: Steam gives a new listing to the oldest eligible buy order, so a new order fills at most this often. */
export type BuyOrderEstimateKind = "estimate" | "upper_bound";

/** `calibration_failed` carries the failing cohort in `calibration`. */
export type BuyOrderEstimateUnavailableReason =
  | "no_bid"
  | "stale_book"
  | "unsupported_item"
  | "unsupported_market"
  | "no_recent_history"
  | "source_unavailable"
  | "not_calibrated"
  | "calibration_failed";

/** Items grouped by `salesAtOrBelowPriceCount`. */
export type BuyOrderCohort = "0" | "1-2" | "3-9" | "10-49" | "50+";

/** Out-of-time check of the item's cohort against a baseline that counts every sale. */
export interface BuyOrderCalibration {
  cohort: BuyOrderCohort;
  horizonHours: number;
  samples: number;
  predicted: number;
  observed: number;
  /** `upper_bound` only: share with an hour that could hold a sale at or below the price. */
  possible?: number;
  /** `predicted - observed`. */
  error: number;
  baselinePredicted: number;
  tolerance: number;
  passed: boolean;
  calibratedAt: IsoDateString;
}

export interface BuyOrderEvidence {
  basis:
    | "labeled_buy_order_sales_at_or_below_price"
    | "hourly_sales_at_or_below_price_upper_bound";
  /** Hours of sale history read, up to 168. */
  windowHours: number;
  salesAtOrBelowPriceCount: number;
}

export interface BuyOrderFillProbability {
  horizonHours: 1 | 24;
  /** 0-1; with `kind: "upper_bound"` the fill probability is at most this. */
  probability: number;
}

export interface AvailableBuyOrderEstimate {
  market: BuyOrderEstimateMarket;
  available: true;
  kind: BuyOrderEstimateKind;
  model: string;
  /** Hourly. */
  calculatedAt: IsoDateString;
  /** When the best bid was read. */
  quoteAt: IsoDateString;
  bestBidCents: Cents;
  bestAskCents: Cents | null;
  /** The order scored: one cent above the best bid. */
  orderPriceCents: Cents;
  evidence: BuyOrderEvidence;
  fillProbability: BuyOrderFillProbability[];
  /** An upper bound is at most `MEDIUM`. */
  confidence: "LOW" | "MEDIUM" | "HIGH";
  calibration: BuyOrderCalibration;
}

export interface UnavailableBuyOrderEstimate {
  market: BuyOrderEstimateMarket;
  available: false;
  reason: BuyOrderEstimateUnavailableReason;
  calibration?: BuyOrderCalibration;
}

/** How likely a buy order one cent above a market's best bid is to fill, from sale history alone. Check `available` before reading the estimate. */
export type BuyOrderEstimate =
  | AvailableBuyOrderEstimate
  | UnavailableBuyOrderEstimate;

/** `GET /v1/liquidity/:marketHashName` — full liquidity model for one item. */
export interface LiquidityResponse {
  canonicalItemId: string;
  marketHashName: string;
  liquidityBadge: LiquidityBadge;
  confidence: LiquidityConfidence;
  coverage: LiquidityCoverage;
  medianTimeToSellHours: number | null;
  p90TimeToSellHours: number | null;
  bestMarketToList: string | null;
  /** What `bestMarketToList` pays; null exactly when it is null. Steam Community Market pays Steam Wallet funds, which cannot be withdrawn. */
  bestMarketToListPayout?: LiquidityPayout | null;
  salesPerDay: number | null;
  activeListings: number | null;
  referenceAskUsdCents: Cents | null;
  marketWideSalesPerDay: number | null;
  marketWideListings: number | null;
  marketsWithSales: number;
  marketsWithDepth: number;
  /** Whole-market saturation (hours), NOT a per-listing estimate. */
  marketWideMedianTimeToSellHours: number | null;
  marketWideP90TimeToSellHours: number | null;
  metrics: LiquidityMarketMetric[];
  /** Data-quality flags, e.g. `sales_data_stale:marketcsgo`. */
  notes: string[];
  /** CS2 only, advisory, one entry per market; absent when the API has no estimates to serve. */
  buyOrderEstimates?: BuyOrderEstimate[];
  calculatedAt: IsoDateString;
}

/** `GET /v1/liquidity/summary/:marketHashName` — slim badge-only projection. */
export interface LiquiditySummaryResponse {
  marketHashName: string;
  liquidityBadge: LiquidityBadge;
  liquidity: LiquidityLabel;
  /** Human time-to-sell, e.g. `"2 - 6 hours"` (`"Insufficient data"` when no estimate is available). */
  estimatedSaleTime: string;
  confidence: LiquidityConfidence;
  /** 0-100, higher sells faster; null when untraded. */
  score: number | null;
  bestMarketToList: string | null;
  /** What `bestMarketToList` pays; null exactly when it is null. Steam Community Market pays Steam Wallet funds, which cannot be withdrawn. */
  bestMarketToListPayout?: LiquidityPayout | null;
  calculatedAt: IsoDateString;
}

/** Request body for `POST /v1/liquidity/batch` (1-100 names). */
export interface LiquidityBatchBody<
  Market extends string = SupportedLiquidityMarket,
> {
  marketHashNames: string[];
  market?: Market;
}

/** `POST /v1/liquidity/batch` — up to 100 full results in one call. */
export interface LiquidityBatchResponse {
  results: LiquidityResponse[];
  notFound: string[];
  requested: number;
  calculatedAt: IsoDateString;
}

/** Bulk-map entry. */
export interface LiquidityBulkItem {
  marketHashName: string;
  liquidity: LiquidityLabel;
  estimatedSaleTime: string;
  liquidityBadge: LiquidityBadge;
  confidence: LiquidityConfidence;
  score: number | null;
  bestMarketToList: string | null;
  /** What `bestMarketToList` pays; null exactly when it is null. Steam Community Market pays Steam Wallet funds, which cannot be withdrawn. */
  bestMarketToListPayout?: LiquidityPayout | null;
  /** Reserved; always `{}` for now. */
  variants: Record<string, never>;
}

export interface LiquidityBulkParams {
  /** ETag from the preceding response. HTTP 304 returns null. */
  ifNoneMatch?: string;
}

/** `GET /v1/liquidity/items/manifest` — cheap change-probe; compare `version` before refetching. */
export interface LiquidityBulkManifest {
  /** Snapshot version / ETag. */
  version: string;
  calculatedAt: IsoDateString;
  /** Recompute cadence as an ISO-8601 duration, e.g. `"PT10M"`. */
  cadence: string;
  markets: string[];
  itemCount: number;
}

/** `GET /v1/liquidity/items` — Enterprise: whole-catalog map keyed by market hash name. */
export interface LiquidityBulkResponse extends LiquidityBulkManifest {
  items: Record<string, LiquidityBulkItem>;
}
