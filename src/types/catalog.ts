import type { IsoDateString } from "./shared";

/** CS2 color class of a paint seed, from the game files before wear. Independent of market pattern tiers. */
export type PatternClass =
  | "Blue Gem"
  | "Blue"
  | "Mixed"
  | "Gold"
  | "Gold Gem"
  | "Fire & Ice"
  | "Fake Fire & Ice"
  | "Tricolor"
  | "Blue Tip"
  | "Red Tip"
  | "Yellow Tip";

/**
 * Pattern measurements of one CS2 paint seed on a Case Hardened finish or a
 * Marble Fade knife. Percentages run from 0 to 100. Each field is null for an
 * unknown seed, another finish or a missing measurement, and absent from
 * responses that predate them.
 */
export interface PatternMeasurements {
  patternClass?: PatternClass | null;
  /** Blue share of the playside. */
  bluePct?: number | null;
  /** Case Hardened only. */
  goldPct?: number | null;
  /** Case Hardened only. */
  purplePct?: number | null;
  /** Blue share of the backside. */
  backsideBluePct?: number | null;
  /** Case Hardened only. */
  backsideGoldPct?: number | null;
  /** Case Hardened only. */
  backsidePurplePct?: number | null;
  /** Marble Fade only: shares of the playside blade tip. */
  redTipPct?: number | null;
  blueTipPct?: number | null;
  yellowTipPct?: number | null;
  /** Version of the measurement method. */
  patternMethodVersion?: number | null;
  /** CS2 depot manifest the measurement was taken from. */
  patternGameBuild?: string | null;
}

export interface CatalogItemParams {
  /** Adds `localizedName` and `nameLocale` in this game language, e.g. `de` or `zh-CN`. */
  lang?: string;
  /** Paint seed from 0 to 1000. Fills the pattern measurements on Case Hardened finishes and Marble Fade knives. */
  paintSeed?: number;
}

export interface CatalogItemPricing {
  /** Best ask in USD cents. */
  ask?: number | null;
  /** Best bid in USD cents. */
  bid?: number | null;
  midPrice?: number | null;
  spreadBps?: number | null;
  bestAskMarket?: string | null;
  bestBidMarket?: string | null;
  marketCount: number;
  freshMarketCount: number;
  listingCount?: number | null;
  volume24h?: number | null;
  changePct24h?: number | null;
  changePct7d?: number | null;
  sparkline24h: number[];
}

export interface CatalogCollection {
  slug: string;
  displayName: string;
}

/** A container that drops the item. */
export interface CatalogCase {
  slug: string;
  displayName: string;
  imageUrl?: string | null;
}

/** A CS2 catalog item with its paint seed's pattern measurements. */
export interface CatalogItem extends PatternMeasurements {
  id: string;
  slug: string;
  name: string;
  localizedName?: string;
  nameLocale?: string;
  imageUrl?: string | null;
  exterior:
    | "FACTORY_NEW"
    | "MINIMAL_WEAR"
    | "FIELD_TESTED"
    | "WELL_WORN"
    | "BATTLE_SCARRED"
    | "NOT_APPLICABLE";
  itemType: string;
  weaponId?: string | null;
  weaponName?: string | null;
  patternName?: string | null;
  rarityName?: string | null;
  rarityColor?: string | null;
  paintIndex?: string | null;
  paintIndexes: string[];
  minFloat?: number | null;
  maxFloat?: number | null;
  /** The skin's full float range, before clamping to the exterior. */
  floatRange?: { min: number; max: number };
  variantClassification?: string | null;
  souvenirOrigin?: "crafted" | "both" | null;
  isStatTrak: boolean;
  isSouvenir: boolean;
  familySlug: string | null;
  popularityScore: number;
  collections: CatalogCollection[];
  /** Null on a Souvenir item whose package is unknown. */
  cases?: CatalogCase[] | null;
  pricing?: CatalogItemPricing | null;
  pricingUpdatedAt?: IsoDateString | null;
  updatedAt: IsoDateString;
  /** The requested paint seed, or null without one. */
  paintSeed?: number | null;
}

/** `GET /v1/catalog/items/:id` and `GET /v1/catalog/items/by-slug/:slug`. */
export interface CatalogItemResponse {
  success: true;
  data: CatalogItem;
  timestamp: IsoDateString;
}
