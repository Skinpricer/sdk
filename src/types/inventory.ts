import type { CopyPopulation, CopyPopulationReason } from "./population";
import type { Cents, IsoDateString, ValueKind } from "./shared";

export type DopplerPhase =
  | "Phase 1"
  | "Phase 2"
  | "Phase 3"
  | "Phase 4"
  | "Ruby"
  | "Sapphire"
  | "Black Pearl"
  | "Emerald";

export interface CopyInput {
  /** The CS2 item's exact market hash name, slug or canonical item id, tried in that order. */
  item: string;
  /** Unrounded, inside the item's wear and the skin's float range. */
  float?: number | null;
  /** An integer from 0 to 1000. */
  paintSeed?: number | null;
  /** Without it a Doppler or Gamma Doppler is priced as any phase. */
  phase?: DopplerPhase | null;
  /** Your own id for the copy, returned with its result. Up to 128 characters. */
  reference?: string | null;
}

export interface InventoryQuote {
  market: string;
  priceCents: Cents;
  /** Seconds since the quote was last confirmed. */
  ageSeconds: number;
}

/** A bid after the market's seller commission and withdrawal fee. */
export interface InventoryNetBid {
  market: string;
  payout: ValueKind;
  /** Gross. */
  bidCents: Cents;
  commissionBps: number;
  withdrawalCents: Cents;
  /** `bidCents - netCents`. */
  feeCents: Cents;
  /** `partial` leaves out tiers or a payout fee; `unknown` stands in a 7% default. */
  feeStatus: "complete" | "partial" | "unknown";
  /** What the seller receives. */
  netCents: Cents;
  ageSeconds: number;
}

export interface InventorySaleMedian {
  /** The venues' 7-day cash sale medians, weighted by their sale counts. */
  priceCents: Cents;
  saleCount: number;
}

export interface InventoryPremium {
  /** The base price in cents times `premiumMultiplier - 1`. Negative for a discount. */
  attributePremiumCents: Cents;
  premiumMultiplier: number;
  /** The 25th to 75th percentile of comparable sales, as premium cents. */
  premiumRangeCents: { low: Cents; high: Cents };
  comparableSaleCount: number;
}

/** `dmarket_sell_listing` is DMarket sold listings only; `dmarket_csfloat_sell_listing` adds CSFloat's. */
export type SeedPremiumSource =
  | "dmarket_sell_listing"
  | "dmarket_csfloat_sell_listing";

export interface SeedInventoryPremium extends InventoryPremium {
  /** The sales the seed fit read. */
  source: SeedPremiumSource;
  /** Set when the estimate pools sales by Case Hardened or Marble Fade class. */
  patternClass?: string;
}

/** What a bid requires of the copy. Null imposes no restriction. */
export interface MatchingBidConditions {
  phase: DopplerPhase | null;
  paintSeed: number | null;
  /** Inclusive. */
  floatMin: number | null;
  /** Exclusive. */
  floatMax: number | null;
}

export interface BestMatchingBid extends InventoryQuote {
  /** Estimated proceeds after the seller commission and withdrawal fee. */
  netCents: Cents;
  /** Set when the API key has a fee profile. */
  feeSource?: "key_profile" | "published";
  /** Every condition of the bid. All null for a bid open to any copy. */
  conditions: MatchingBidConditions;
}

/** `no_fresh_bid`: no fresh bid this copy fills. `unavailable`: the bids could not be read. */
export type BestMatchingBidReason = "no_fresh_bid" | "unavailable";

export type FloatPremiumReason =
  | "no_float"
  | "not_published"
  | "unavailable"
  | "float_out_of_range"
  | "no_curve"
  | "no_base"
  | "too_few_comparables"
  | "spread_too_wide";

export type SeedPremiumReason =
  | "no_paint_seed"
  | "not_published"
  | "unavailable"
  | "no_seed_effect"
  | "insufficient_sales"
  | "no_base";

export interface ValuedCopy {
  canonicalItemId: string;
  marketHashName: string;
  slug: string;
  /** The highest fresh bid that pays cash, gross of fees. */
  bestBid: InventoryQuote | null;
  /** The fresh cash bid that nets the most after fees. */
  cashOut: InventoryNetBid | null;
  /** The lowest fresh cash ask. */
  bestAsk: InventoryQuote | null;
  saleMedian7d: InventorySaleMedian | null;
  /** The plain price both premiums are relative to: the item's 14-day median DMarket sale. */
  plainPriceCents: Cents | null;
  float: number | null;
  paintSeed: number | null;
  /**
   * The highest fresh cash bid, gross, whose every float, phase and paint seed
   * condition this copy meets. A copy attribute that is unknown meets no
   * condition. Absent from responses that predate it.
   */
  bestMatchingBid?: BestMatchingBid | null;
  /** Why `bestMatchingBid` is null; null when it is set. */
  bestMatchingBidReason?: BestMatchingBidReason | null;
  /**
   * What the float adds to, or takes from, `plainPriceCents`. It and
   * `seedPremium` are two estimates of the same copy: never add them together.
   */
  floatPremium: InventoryPremium | null;
  floatPremiumReason: FloatPremiumReason | null;
  /** What the seed, Fade percentage or pattern class adds to, or takes from, `plainPriceCents`. */
  seedPremium: SeedInventoryPremium | null;
  seedPremiumReason: SeedPremiumReason | null;
  /** Copies of the skin seen in this copy's group and its float rank among them. Absent from responses that predate it. */
  population?: CopyPopulation | null;
  /** Why `population` is null; null when it is set. */
  populationReason?: CopyPopulationReason | null;
}

export type CopyValuationErrorCode =
  | "invalid"
  | "not_found"
  | "ambiguous"
  | "phase_not_found"
  | "float_outside_wear";

export interface CopyValuationError {
  code: CopyValuationErrorCode;
  message: string;
}

export interface PricedCopyResult {
  reference: string | null;
  copy: ValuedCopy;
  error: null;
}

export interface FailedCopyResult {
  reference: string | null;
  copy: null;
  error: CopyValuationError;
}

/** Exactly one of `copy` and `error` is set; check `error` to tell which. */
export type CopyValuationResult = PricedCopyResult | FailedCopyResult;

export interface CopyValuationResponse {
  pricedAt: IsoDateString;
  /** One result per copy sent, in the same order. */
  results: CopyValuationResult[];
}
