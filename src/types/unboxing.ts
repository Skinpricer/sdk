import type { Cents, IsoDateString } from "./shared";
import type { ScreenerExterior } from "./screener";

/**
 * How far a container's valuation goes. `available` and `estimated` carry
 * statistics; the others carry an `unavailableReason`.
 */
export type UnboxingStatus =
  | "available"
  | "estimated"
  | "incomplete"
  | "unsupported"
  | "awaiting_catalog";

/**
 * `fresh_cash_bids`: every outcome has a fresh cash bid.
 * `unpriced_outcomes_zero`: outcomes without one count as zero proceeds.
 */
export type UnboxingStatisticsBasis =
  | "fresh_cash_bids"
  | "unpriced_outcomes_zero";

/**
 * Estimates in the model. `unpriced_outcomes_zero`: outcomes without a fresh
 * cash bid count as zero proceeds. `uniform_float_wear`: wear odds assume a
 * uniform float within the source bounds. `doppler_phase_proxy`: Doppler
 * phases share the price without a phase. `assumed_key_price`: the key costs an
 * assumed USD store price.
 */
export type UnboxingCaveat =
  | "unpriced_outcomes_zero"
  | "uniform_float_wear"
  | "doppler_phase_proxy"
  | "assumed_key_price";

/** Where the key cost comes from. A valuation can also report `override`, a `keyCostCents` you passed. */
export type UnboxingKeyCostSource = "assumed_usd_key_price" | "keyless";

/**
 * `pattern_class`: a pattern class of the finish from the game's pattern
 * tables (Case Hardened, Marble Fade, Doppler gems); every class is listed, so
 * the classes of a finish or phase sum to its drop probability.
 * `premium_seed`: a seed or Fade bucket with a confirmed premium.
 * `doppler_phase`: one Doppler phase. `float_tail`: the top 1% or the next 1%
 * of the finish's float range.
 */
export type UnboxingRarePullKind =
  | "pattern_class"
  | "premium_seed"
  | "doppler_phase"
  | "float_tail";

export type UnboxingRarePullPremiumSource =
  | "seed_premium"
  | "phase_cash_bid"
  | "float_premium";

/**
 * `counted`: adds to `evWithRarePulls`. `not_counted`: priced, but with no
 * confirmed premium over the plain copy, so it adds nothing. `not_priced`: no
 * premium or bid is published; it adds nothing and is not a zero value.
 */
export type UnboxingRarePullStatus = "counted" | "not_counted" | "not_priced";

export interface UnboxingQuote {
  market: string;
  /** Integer USD cents. An outcome bid is net of seller fees. */
  priceCents: Cents;
  /** `ask` on `caseQuote`, `bid` on an outcome quote. */
  priceKind: "ask" | "bid";
  /** True only for a fresh case ask on a market with a retail checkout. Always false on an outcome bid. */
  purchasable: boolean;
  updatedAt: IsoDateString;
}

export interface UnboxingOutcome {
  canonicalItemId: string | null;
  familyName: string;
  exterior: ScreenerExterior;
  isStatTrak: boolean;
  rare: boolean;
  /** Unconditional probability per opening, unpriced outcomes included. */
  probability: number;
  quote: UnboxingQuote | null;
  missingReason: string | null;
}

export interface UnboxingStatistics {
  expectedProceedsCents: Cents;
  expectedProfitCents: Cents;
  /** EV / opening cost minus one, in basis points. */
  edgeBps: number;
  profitProbability: number;
  rareSpecialProbability: number;
  payoffMedianCents: Cents;
  /** 5th percentile of proceeds minus case and key cost. */
  payoffP05Cents: Cents;
  payoffP95Cents: Cents;
  /** `max(0, -payoffP05Cents)`. */
  valueAtRisk5Cents: Cents;
  varianceCentsSquared: number;
}

export interface UnboxingRarePullFloatRange {
  from: number;
  to: number;
}

/** A special copy of a covert, knife or glove finish, with its odds and value. */
export interface UnboxingRarePull {
  kind: UnboxingRarePullKind;
  familyName: string;
  label: string;
  phase: string | null;
  /** Paint seeds in the pull, out of the 1,001 seeds 0 to 1000. */
  seedCount: number | null;
  floatRange: UnboxingRarePullFloatRange | null;
  /** Unconditional probability per opening. */
  probability: number;
  /** `round(1 / probability)`. */
  oneInOpens: number | null;
  /** Fresh net cash bid of the plain copy, averaged over the priced wears and StatTrak. For a Doppler phase, the copy without a phase. */
  plainValueCents: Cents | null;
  /** `plainValueCents` times the premium, or a Doppler phase's own cash bid. Null when nothing priced it. */
  valueCents: Cents | null;
  premiumMultiplier: number | null;
  premiumSource: UnboxingRarePullPremiumSource;
  /** The sales the seed premium read, or the float premium market. */
  premiumSourceDetail: string | null;
  /** Sales behind the premium. */
  sampleSize: number | null;
  status: UnboxingRarePullStatus;
  reason: string | null;
  /** Probability within this pull that nothing priced. */
  unpricedProbability: number;
  /** What the pull adds to EV per opening: probability times (value minus plain value) when counted, else 0. */
  evContributionCents: number;
}

/** `GET /v1/containers/{id}/unboxing-ev` and `GET /v1/containers/{id}/nav`. */
export interface UnboxingValuation {
  containerId: string;
  slug: string;
  name: string;
  game: "cs2";
  status: UnboxingStatus;
  unavailableReason: string | null;
  caseQuote: UnboxingQuote | null;
  keyCostCents: Cents | null;
  keyCostSource: UnboxingKeyCostSource | "override" | null;
  openingCostCents: Cents | null;
  /** Expected proceeds minus key cost. */
  navCents: Cents | null;
  /** Case price / NAV minus one, in basis points. Null when NAV is not positive. */
  premiumBps: number | null;
  statistics: UnboxingStatistics | null;
  statisticsBasis: UnboxingStatisticsBasis | null;
  /** Probability that resolves to catalog items. */
  catalogCoverageProbability: number;
  /** Probability with a fresh cash bid. Missing probability is never redistributed. */
  pricedProbability: number;
  unpricedProbability: number;
  /** Probability times proceeds over priced outcomes only. Not the EV when coverage is incomplete. */
  pricedContributionCents: number;
  outcomes: UnboxingOutcome[];
  caveats: UnboxingCaveat[];
  assumptions: string[];
  oddsSource: string;
  modelVersion: string;
  feeModelVersion: string;
  calculatedAt: IsoDateString;
  rarePullsModelVersion?: string;
  /** Null when the premium sources are not served. */
  rarePulls?: UnboxingRarePull[] | null;
  /** Sum of the pulls' `evContributionCents`, rounded. A copy that is two kinds of pull counts in both. */
  rarePullsExtraCents?: Cents | null;
  /** `statistics.expectedProceedsCents` plus `rarePullsExtraCents`. The plain EV is unchanged. Null when EV is null. */
  evWithRarePulls?: Cents | null;
}

export interface UnboxingParams {
  /** Assumed key cost in USD cents, 0 to 100000. */
  keyCostCents?: number;
}

export interface UnboxingSimulateParams extends UnboxingParams {
  /** Independent single-opening trials, 1 to 10000. Defaults to 1000. */
  n?: number;
  /** uint32 seed for a reproducible run. Defaults to 574. */
  seed?: number;
}

export interface UnboxingHistogramBin {
  payoffCents: Cents;
  count: number;
}

export interface UnboxingSimulation {
  n: number;
  seed: number;
  /** Sampled statistics over `n` single openings, on the valuation's statistics basis. */
  statistics: UnboxingStatistics;
  histogram: UnboxingHistogramBin[];
}

/** `GET /v1/containers/{id}/simulate`. `simulation` is null when the valuation has no statistics. */
export interface UnboxingSimulationResponse {
  valuation: UnboxingValuation;
  simulation: UnboxingSimulation | null;
}

export interface UnboxingIndexConstituent {
  containerId: string;
  canonicalItemId: string;
  slug: string;
  caseQuote: UnboxingQuote;
  keyCostCents: Cents;
  keyCostSource: UnboxingKeyCostSource;
  openingCostCents: Cents;
  expectedProceedsCents: Cents;
  edgeBps: number;
  statisticsBasis: UnboxingStatisticsBasis;
  unpricedProbability: number;
  /** Outcomes counted as zero proceeds. Their quotes stay null. */
  unpricedOutcomes: UnboxingOutcome[];
  caveats: UnboxingCaveat[];
}

export interface UnboxingIndexExclusion {
  containerId: string;
  canonicalItemId: string;
  slug: string;
  status: UnboxingStatus;
  pricedProbability: number;
  reason: string;
}

/** `GET /v1/index/unboxing-ev`. Built every five minutes. 100 is breakeven. */
export interface UnboxingIndexSnapshot {
  /** 100 plus the mean constituent edge in percentage points. */
  value: number | null;
  meanEdgeBps: number | null;
  methodology: "equal_weight_ev_to_opening_cost";
  includedCount: number;
  excludedCount: number;
  constituents: UnboxingIndexConstituent[];
  exclusions: UnboxingIndexExclusion[];
  modelVersion: string;
  feeModelVersion: string;
  calculatedAt: IsoDateString;
  /** When the oldest catalog and quote read of the snapshot started. */
  asOf: IsoDateString;
  ageSeconds: number;
  maxAgeSeconds: number;
}

/** A priced special copy worth more than the plain copy. */
export interface UnboxingTopRarePull {
  kind: UnboxingRarePullKind;
  familyName: string;
  label: string;
  phase: string | null;
  /** Probability per opening. */
  probability: number;
  oneInOpens: number;
  /** Net cash bid of the plain copy. */
  plainValueCents: Cents;
  valueCents: Cents;
}

export type UnboxingRarePullSort = "chance" | "share";

export interface UnboxingRarePullsParams {
  /** Count only special copies worth at least this, in USD cents. Defaults to 0. */
  minValueCents?: number;
  /** `chance` (default) or `share`. */
  sort?: UnboxingRarePullSort;
}

export interface UnboxingRarePullRankingRow {
  rank: number;
  containerId: string;
  canonicalItemId: string;
  slug: string;
  /** Sum of the per-opening probabilities of the special copies worth at least `minValueCents`. Pulls can overlap, so this is an upper bound on the chance of at least one. */
  chance: number;
  oneInOpens: number | null;
  /** Special copies worth at least `minValueCents`. */
  specialCount: number;
  /** Plain EV. */
  expectedProceedsCents: Cents | null;
  rarePullsExtraCents: Cents;
  evWithRarePulls: Cents | null;
  /** `rarePullsExtraCents / evWithRarePulls`, in basis points. Null without EV. */
  shareBps: number | null;
  topRarePull: UnboxingTopRarePull | null;
}

/** `GET /v1/index/unboxing-rare-pulls`. Read from the same snapshot as the index. */
export interface UnboxingRarePullRanking {
  sort: UnboxingRarePullSort;
  minValueCents: Cents;
  containers: UnboxingRarePullRankingRow[];
  rarePullsModelVersion: string;
  calculatedAt: IsoDateString;
  asOf: IsoDateString;
  ageSeconds: number;
  maxAgeSeconds: number;
}

export interface UnboxingSummaryEstimate {
  /** Expected seller-net cash proceeds of one opening. */
  expectedProceedsCents: Cents;
  /** Container ask plus key cost. */
  openingCostCents: Cents;
  caseQuote: UnboxingQuote;
  keyCostCents: Cents;
  keyCostSource: UnboxingKeyCostSource;
  expectedProfitCents: Cents;
  edgeBps: number;
  statisticsBasis: UnboxingStatisticsBasis;
  unpricedProbability: number;
}

/** `GET /v1/public/containers/{id}/unboxing-summary`. The container's index numbers. */
export interface UnboxingSummary {
  containerId: string;
  canonicalItemId: string;
  slug: string;
  game: "cs2";
  status: UnboxingStatus;
  unavailableReason: string | null;
  /** Null when the index excludes the container. */
  estimate: UnboxingSummaryEstimate | null;
  caveats: UnboxingCaveat[];
  modelVersion: string;
  feeModelVersion: string;
  calculatedAt: IsoDateString;
  asOf: IsoDateString;
  ageSeconds: number;
  maxAgeSeconds: number;
  /** The three most valuable special copies, with their odds. Empty when none is priced. */
  topRarePulls?: UnboxingTopRarePull[];
}
