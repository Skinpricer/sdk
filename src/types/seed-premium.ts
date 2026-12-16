import type { InventoryPremium, SeedPremiumSource } from "./inventory";
import type { Cents, IsoDateString } from "./shared";

export type SeedPremiumPooling = "seed" | "fade_percentage" | "pattern_class";

export type SeedPremiumStatus =
  | "published"
  | "no_seed_effect"
  | "insufficient_sales";

export interface SeedPremiumVenue {
  copies: number;
  sales: number;
}

/** A copy sold on both markets counts once on each. */
export interface SeedPremiumVenues {
  dmarket: SeedPremiumVenue;
  csfloat: SeedPremiumVenue;
}

export interface FadeRange {
  /** Inclusive lower percentage. */
  from: number;
  /** Exclusive upper percentage, except at 100. */
  to: number;
}

export interface SeedPremiumRange {
  low: number;
  high: number;
}

interface SeedPremiumRow {
  fadeRange: FadeRange | null;
  patternClass?: string;
  premium: boolean;
  range: SeedPremiumRange | null;
  copies: number;
  sales: number;
  newestSaleAt: IsoDateString;
}

export interface SeedPremiumUnit extends SeedPremiumRow {
  /** Null for a Fade bucket or pattern class. A class also has a null `fadeRange`. */
  seed: number | null;
  /** All seeds in the class at fit time, including those without sales. */
  memberSeeds?: number[];
  venues?: SeedPremiumVenues;
  /** Null along with `range` for too few copies or a class that failed its own test. */
  premiumMultiplier: number | null;
}

interface SeedPremiumHeader {
  finish: string;
  phase: string;
  pooling: SeedPremiumPooling;
  source: SeedPremiumSource;
  revision: string;
  fittedAt: IsoDateString;
  windowFrom: IsoDateString;
  methodVersion: number;
  status: SeedPremiumStatus;
}

/** `GET /v2/public/seed-premium`. */
export interface SeedPremiumFinishResponse extends SeedPremiumHeader {
  copies: number;
  sales: number;
  venues: SeedPremiumVenues;
  newestSaleAt: IsoDateString | null;
  heldOut: {
    cutoffAt: IsoDateString;
    fitCopies: number;
    testCopies: number;
    premiumUnits: number;
    testedPremiumUnits: number;
    premiumTestCopies: number;
    premiumTestMultiplier: number | null;
    otherTestMultiplier: number | null;
    lift: number | null;
    pValue: number | null;
    rankCorrelation: number | null;
    rankUnits: number;
    passed: boolean;
  };
  /** One row per seed, Fade bucket or pattern class with sales. Empty for unpublished finishes. */
  seeds: SeedPremiumUnit[];
}

/** `GET /v2/public/seed-premium/{seed}` for one finish. */
export interface SeedPremiumSeedResponse extends SeedPremiumHeader {
  finishStatus: SeedPremiumStatus;
  seed: number;
  /** Null for an unpublished finish or a seed or pool without sales. */
  result: SeedPremiumUnit | null;
}

export interface SeedLookupFinish extends SeedPremiumRow {
  finish: string;
  phase: string;
  pooling: SeedPremiumPooling;
  premiumMultiplier: number;
  liveListings: number | null;
}

/** `GET /v2/public/seed-premium/seeds/{seed}` lists only finishes with an estimate. */
export interface SeedLookupResponse {
  seed: number;
  revision: string | null;
  fittedAt: IsoDateString | null;
  publishedFinishes: number;
  listingsCheckedAt: IsoDateString | null;
  reason: "seed_out_of_range" | "no_published_finish" | "no_premium" | null;
  premiums: SeedLookupFinish[];
  noPremium: SeedLookupFinish[];
}

export interface UnderpricedPattern {
  marketHashName: string;
  market: string;
  listingId: string | null;
  listingUrl: string | null;
  priceCents: Cents;
  float: number;
  paintSeed: number;
  plainPriceCents: Cents;
  seedLowCents: Cents;
  seedHighCents: Cents;
  pooling: SeedPremiumPooling;
  patternClass?: string;
  copies: number;
  sales: number;
  /** `1 - priceCents / seedLowCents`. */
  gap: number;
  lastSeenAt: IsoDateString;
}

/** `GET /v2/public/underpriced-patterns`. */
export interface UnderpricedPatternsResponse {
  builtAt: IsoDateString;
  listings: UnderpricedPattern[];
}

export interface CopyCheckSeedPremium extends InventoryPremium {
  venue: "dmarket" | "dmarket_csfloat";
  windowDays: number;
  patternClass?: string;
}

/** Seed fields on new and saved `/v2/public/copy-checks` responses. */
export interface CopyCheckSeedFields {
  seedPremium: CopyCheckSeedPremium | null;
  seedPremiumReason: string | null;
}
