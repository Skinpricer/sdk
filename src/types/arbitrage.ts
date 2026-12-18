import type { KnownMarket } from "./markets";
import type { Cents, IsoDateString, QuotePriceKind } from "./shared";

/**
 * Sorting by spreadBps ranks opportunities by netSpreadBps after seller commission.
 * Sorting by riskAdjusted ranks by riskAdjustedNetSpreadBps, with null values last.
 */
export type ArbitrageSort = "estimatedNetCents" | "spreadBps" | "riskAdjusted";

/** The price series behind holdRiskBps: the item risk card's basis. */
export type ArbitrageHoldRiskBasis =
  | "steam_daily_sale_median"
  | "cash_weekly_sale_median";

/**
 * Why holdRiskBps is null: the item has no risk card, its card has too few
 * sales for a VaR, or the cards could not be read.
 */
export type ArbitrageHoldRiskReason = "no_card" | "no_var" | "unavailable";

export interface ArbitrageParams {
  /** Max opportunities to return (1–100, default 50). */
  limit?: number;
  /** Minimum spread after estimated seller commission, in basis points (default 200). */
  minSpreadBps?: number;
  /**
   * Minimum verified buy-side notional in integer USD cents (default 1000).
   * Positive values require verified capacity; 0 also includes indicative price pairs.
   */
  minNotionalCents?: number;
  /**
   * @deprecated Use {@link ArbitrageParams.minNotionalCents}. Sent as
   * `minNotionalCents`; ignored when that is set.
   */
  minNotional?: number;
  sort?: ArbitrageSort;
  /**
   * Minimum riskAdjustedNetSpreadBps (-20000 to 20000). When set, opportunities
   * with a null value are left out.
   */
  minRiskAdjustedSpreadBps?: number;
  markets?: KnownMarket[];
  /** Maximum candidate items to consider (50–1000, default 500). */
  candidateLimit?: number;
}

export interface ArbitrageQuote {
  market: string;
  price: Cents;
  /** Aggregate quantity reported by the market; it does not verify availability at this price. */
  quoteSize: number;
  /** Verified observed quantity at this quote's price; null when unavailable. */
  priceLevelQuantity: number | null;
  updatedAt: IsoDateString;
  isStale: boolean;
  priceKind?: QuotePriceKind;
  /** True only for an ask you can buy at now. Always false on a bid. */
  purchasable?: boolean;
}

export interface ArbitrageFreshness {
  buyAgeMs: number;
  sellAgeMs: number;
}

export interface ArbitrageOpportunity {
  canonicalItemId: string;
  marketHashName: string;
  slug: string;
  imageUrl: string | null;
  buy: ArbitrageQuote;
  sell: ArbitrageQuote;
  /** Gross spread relative to the buy price, in basis points, before seller fees. */
  spreadBps: number;
  /** Gross per-unit sell price minus buy price, before seller fees. */
  spreadCents: Cents;
  /** Spread after estimated seller commission, relative to the buy price, in basis points. */
  netSpreadBps: number;
  /** Estimated per-unit proceeds after seller commission minus the buy price; excludes withdrawal and transfer costs. */
  estimatedNetCents: Cents;
  /** Estimated seller commission applied to the sell quote, in basis points. */
  sellerFeeBps: number;
  /** Version identifier of the estimated fee model. */
  feeModelVersion: string;
  /** Whether the seller commission uses an assumed default rate. */
  assumedFees?: boolean;
  /** Matched capacity at the displayed buy and sell prices; null when either leg is unverified. */
  maxTradableQuantity: number | null;
  /** Buy-side notional for verified capacity in USD cents; null when unknown. */
  estimatedNotionalCents: Cents | null;
  /** Days the bought item is held before it can be sent to the sell market; 0 means no hold. */
  holdDays?: number;
  /**
   * The item's 95% 7-day historical value at risk, in basis points, floored at 0.
   * 0 when holdDays is 0; null when unknown (see holdRiskReason).
   */
  holdRiskBps?: number | null;
  /** Null when the item has no risk card or the cards could not be read. */
  holdRiskBasis?: ArbitrageHoldRiskBasis | null;
  /** Null when holdRiskBps is set. */
  holdRiskReason?: ArbitrageHoldRiskReason | null;
  /** netSpreadBps minus holdRiskBps; can be negative. Null when holdRiskBps is null. */
  riskAdjustedNetSpreadBps?: number | null;
  feeNotes: string;
  freshness: ArbitrageFreshness;
  calculatedAt: IsoDateString;
}

/** How holdRiskBps is measured for every opportunity in a response. */
export interface ArbitrageHoldRiskModel {
  method: "historical_var";
  /** VaR confidence level, such as 0.95. */
  confidence: number;
  /** VaR horizon in days. */
  horizonDays: number;
  description: string;
}

/** `GET /v1/arbitrage/opportunities` (camelCase). */
export interface ArbitrageOpportunitiesResponse {
  opportunities: ArbitrageOpportunity[];
  totalCandidates: number;
  holdRiskModel?: ArbitrageHoldRiskModel;
  calculatedAt: IsoDateString;
}
