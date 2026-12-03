import type { Cents, IsoDateString } from "./shared";

export type FloatPremiumMarket = "dmarket_sell_listing";
export type FloatPremiumConfidence = "high" | "medium";
export type FloatPremiumBandReason = "too_few_comparables" | "spread_too_wide";
export type FloatPremiumEstimateReason =
  | FloatPremiumBandReason
  | "float_out_of_range"
  | "no_curve"
  | "no_base";

export interface FloatPremiumBandsParams {
  marketHashName: string;
  phase?: string;
}

export interface FloatPremiumEstimateParams extends FloatPremiumBandsParams {
  float: number;
  /** Defaults to `dmarket_sell_listing`. */
  market?: FloatPremiumMarket;
}

export interface FloatBand {
  kind: "float_bin" | "percentile";
  fromFloat: number;
  toFloat: number;
}

export interface AttributePremium {
  market: FloatPremiumMarket;
  /** The item's 14-day median sale on this market. */
  baseValueCents: Cents;
  /** Negative when the band trades at a discount. */
  attributePremiumCents: Cents;
  premiumMultiplier: number;
  /** The 25th to 75th percentile of comparable sales, expressed as premium cents. */
  premiumRangeCents: { low: Cents; high: Cents };
  premiumConfidence: FloatPremiumConfidence;
  comparableSaleCount: number;
  comparableWindowDays: number;
  floatBand: FloatBand;
  components: Array<{ attribute: "float"; premiumCents: Cents }>;
  modelVersion: string;
  fittedAt: IsoDateString;
}

export interface FloatPremiumEstimateResponse {
  marketHashName: string;
  phase: string;
  float: number;
  market: FloatPremiumMarket;
  premium: AttributePremium | null;
  reason: FloatPremiumEstimateReason | null;
}

export interface FloatPremiumBandRow extends FloatBand {
  comparableSaleCount: number;
  premiumMultiplier: number | null;
  premiumConfidence: FloatPremiumConfidence | null;
  reason: FloatPremiumBandReason | null;
}

export interface FloatPremiumMarketBands {
  market: FloatPremiumMarket;
  /** Null when there are too few sales to calculate the 14-day median. */
  baseValueCents: Cents | null;
  itemSaleCount: number;
  comparableWindowDays: number;
  modelVersion: string;
  fittedAt: IsoDateString;
  bands: FloatPremiumBandRow[];
}

export interface FloatPremiumBandsResponse {
  marketHashName: string;
  phase: string;
  markets: FloatPremiumMarketBands[];
}
