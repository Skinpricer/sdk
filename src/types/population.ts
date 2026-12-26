import type { DopplerPhase } from "./inventory";
import type { IsoDateString } from "./shared";

/**
 * Distinct copies (item, paint seed and float to 8 decimals) seen on
 * listings and sales: a lower bound, not the number in existence.
 */
export interface PopulationCounts {
  seen: number;
  /** Copies last seen in the 30 days before `generatedAt`. */
  seen30d: number;
  /** Copies last seen in the 365 days before `generatedAt`. */
  seen365d: number;
  /** Copies whose newest listing row is listed and under 30 minutes old. */
  listedNow: number;
}

export interface PopulationPhase extends PopulationCounts {
  /** Null for copies no sighting named a phase for. */
  phase: DopplerPhase | null;
}

export interface PopulationPatternClass extends PopulationCounts {
  /** The Doppler phase whose seeds the class ranks; null for other finishes and the unknown class. */
  phase: string | null;
  /** A pattern class, or null for seeds without a measurement. */
  patternClass: string | null;
}

/** A 10-point band of playside blue share. Both edges are null for seeds without a measurement. */
export interface PopulationBlueBand extends PopulationCounts {
  fromPct: number | null;
  toPct: number | null;
}

/** A 0.01 float band. `toFloat` is exclusive, except that a band ending at 1 includes 1. */
export interface PopulationFloatBand extends PopulationCounts {
  fromFloat: number;
  toFloat: number;
}

/** One market hash name of the finish. */
export interface PopulationVariant {
  marketHashName: string;
  exterior: string;
  statTrak: boolean;
  souvenir: boolean;
  copies: PopulationCounts;
  /** The earliest listing or sale of any copy, not the release date. Null without a copy. */
  firstSeenAt: IsoDateString | null;
  /** The venues at least one counted copy was seen on. */
  venues: string[];
  /** Unknown phase last. Null for a finish without phases. */
  phases: PopulationPhase[] | null;
  /** Unknown class last. Null for a finish without CS2 pattern measurements. */
  patternClasses: PopulationPatternClass[] | null;
  /** Unknown band last. Null when `patternClasses` is, and for Doppler finishes. */
  blueBands: PopulationBlueBand[] | null;
  /** Bands without a copy are left out. */
  floatBands: PopulationFloatBand[];
}

/** `GET /v2/public/population`. */
export interface PopulationResponse {
  /** The item as requested. */
  item: string;
  /** The finish counted, without star or StatTrak. */
  finish: string;
  generatedAt: IsoDateString;
  /** What the counts count. */
  counting: string;
  /** One entry per market hash name, by name. */
  variants: PopulationVariant[];
}

/**
 * How many copies of a skin have been seen in a copy's group, and the
 * copy's float rank among them. A lower bound, not the number in existence.
 */
export interface CopyPopulation {
  /** `phase` when the Doppler phase is known, else `pattern_class` when the seed has one, else `item`. */
  group: "phase" | "pattern_class" | "item";
  /** The phase or pattern class; null for group `item`. */
  groupName: string | null;
  /** The seed's pattern class whatever the group. Null without a seed, a known Doppler phase or a measurement. */
  patternClass: string | null;
  /** The N of "1 of N seen". */
  seenInGroup: number;
  /** Copies seen of the market hash name, every group. */
  seenInItem: number;
  /** Whether this exact copy (seed and float to 8 decimals) has been seen. */
  copySeen: boolean;
  /** 1 for the lowest float, counted among the copies seen plus this one when it was never seen. Null without a float. */
  floatRank: number | null;
  /** How many copies `floatRank` ranks among. Null without a float. */
  floatRankOf: number | null;
}

/** `not_counted`: the item is not a counted CS2 skin. `population_unavailable`: the counts could not be read. */
export type CopyPopulationReason = "not_counted" | "population_unavailable";

/** Population fields on new `/v2/public/copy-checks` responses. Revisions saved before them lack both. */
export interface CopyCheckPopulationFields {
  population?: CopyPopulation | null;
  populationReason?: CopyPopulationReason | null;
}
