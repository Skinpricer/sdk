import type { Game } from "./games";
import type { Cents, IsoDateString } from "./shared";

export type ScreenerExterior =
  | "FACTORY_NEW"
  | "MINIMAL_WEAR"
  | "FIELD_TESTED"
  | "WELL_WORN"
  | "BATTLE_SCARRED"
  | "NOT_APPLICABLE";

export type ScreenerItemType =
  | "SKIN"
  | "STICKER"
  | "AGENT"
  | "KEYCHAIN"
  | "PATCH"
  | "GRAFFITI"
  | "MUSIC_KIT"
  | "COLLECTIBLE"
  | "CASE"
  | "KEY"
  | "GLOVE";

/** The class of a price move across venues. */
export type ScreenerMoveClass =
  | "confirmed"
  | "single_venue_group"
  | "opposed"
  | "thin";

export type ScreenerSort =
  | "askCents"
  | "sales7d"
  | "sales30d"
  | "sales90d"
  | "saleMedian7dCents"
  | "saleMedian30dCents"
  | "saleMedian90dCents"
  | "saleMedian7dVs30d"
  | "saleMedian30dVs90d"
  | "sellHours"
  | "sellSpeedSales"
  | "soldWithin24h"
  | "moveChange"
  | "listingCount"
  | "listingChange7d"
  | "listingChange30d"
  | "daysOfSupply"
  | "volatility"
  | "drawdown"
  | "worstDrawdown"
  | "historicalVar7d95"
  | "rentShare"
  | "shortRentShare";

/** A row factor that can be null. */
export type ScreenerFactor =
  | "sales"
  | "sellSpeed"
  | "move1d"
  | "move7d"
  | "supply"
  | "risk"
  | "rent";

/**
 * Inclusive bounds on row values. A bound on a factor that can be null leaves
 * out rows without a value and counts them in `excluded`.
 */
export interface ScreenerRangeFilters {
  /** Best cash ask, USD cents. */
  minAskCents?: number;
  maxAskCents?: number;
  /** `sales.median7dVs30d`: 0.1 is 10%. */
  minSaleMedian7dVs30d?: number;
  maxSaleMedian7dVs30d?: number;
  /** `sales.median30dVs90d`. */
  minSaleMedian30dVs90d?: number;
  maxSaleMedian30dVs90d?: number;
  /** `sales.sales30d`. */
  minSales30d?: number;
  maxSales30d?: number;
  /** `sellSpeed.medianHours`. */
  minSellHours?: number;
  maxSellHours?: number;
  /** `sellSpeed.soldWithin24hShare`, 0 to 1. */
  minSoldWithin24h?: number;
  maxSoldWithin24h?: number;
  /** `supply.change30dPercent`: -20 is -20%. */
  minListingChange30d?: number;
  maxListingChange30d?: number;
  /** `supply.daysOfSupply`. */
  minDaysOfSupply?: number;
  maxDaysOfSupply?: number;
  /** `risk.weeklyVolatility`. Needs feature `item_risk`. */
  minVolatility?: number;
  maxVolatility?: number;
  /** `risk.currentDrawdown`. Needs feature `item_risk`. */
  minDrawdown?: number;
  maxDrawdown?: number;
  /** `rent.longRentPerYoupinAsk`. */
  minRentShare?: number;
  maxRentShare?: number;
}

export interface ScreenerParams extends ScreenerRangeFilters {
  game: Game;
  /**
   * The move class of the `moveWindow` move. `unconfirmed` is any class but
   * `confirmed`; `none` is a flat window. Rows without a move are left out.
   */
  moveClass?: ScreenerMoveClass | "unconfirmed" | "none";
  /** The move window, in days, that `moveClass` and the `moveChange` sort read. Default 7. */
  moveWindow?: 1 | 7;
  itemType?: ScreenerItemType;
  /** Exact weapon name, any case. */
  weaponName?: string;
  /** Exact rarity name, any case: `Covert`. */
  rarity?: string;
  exterior?: ScreenerExterior;
  isStatTrak?: boolean;
  /**
   * Default `sales30d`. Rows without a value come last, then by
   * `canonicalItemId`. The risk sorts need feature `item_risk`.
   */
  sort?: ScreenerSort;
  /** Default `desc`. */
  order?: "asc" | "desc";
  /** 1 to 200, default 50. */
  limit?: number;
  /** `nextCursor` of the previous page. Send the same filters, sort and order with it. */
  cursor?: string;
}

export interface ScreenerBestAsk {
  /** USD cents, before fees. */
  cents: Cents;
  market: string;
  observedAt: IsoDateString;
  /** No cash venue had a fresh ask, so this is the cheapest stale one. */
  stale: boolean;
}

export interface ScreenerSales {
  /** The last closed UTC day of every window. */
  windowEnd: string;
  sales7d: number;
  sales30d: number;
  sales90d: number;
  median7dCents: Cents | null;
  median30dCents: Cents | null;
  median90dCents: Cents | null;
  /** `median7dCents / median30dCents - 1`. The 30 days include the 7. */
  median7dVs30d: number | null;
  /** `median30dCents / median90dCents - 1`. */
  median30dVs90d: number | null;
  /** Cash venues with sales in the 30 days. */
  venues30d: string[];
}

export interface ScreenerSellSpeed {
  asOf: IsoDateString;
  basis: "item" | "pooled";
  priceTier: "under_5" | "5_to_50" | "50_to_500" | "500_plus";
  windowDays: number;
  referencePriceCents: Cents;
  referenceSales: number;
  /** Sales at 1.00x to 1.03x the reference price. */
  bandSales: number;
  /** Median hours from listing to sale in the band; null below 5 band sales. */
  medianHours: number | null;
  soldWithin24hShare: number | null;
}

export interface ScreenerMove {
  asOf: IsoDateString;
  windowDays: 1 | 7;
  from: string;
  to: string;
  direction: "up" | "down" | "flat";
  class: ScreenerMoveClass | null;
  /** The change of the western cash median: 0.08 is 8%. */
  change: number;
  venues: number;
  agreeing: number;
  youpinChange: number | null;
  steamChange: number | null;
  sales: { window: number | null; baseline: number | null };
}

export interface ScreenerSupply {
  asOf: IsoDateString;
  listingCount: number | null;
  /** Percent: -4.2 is -4.2%. */
  change7dPercent: number | null;
  change30dPercent: number | null;
  markets30d: string[];
  daysOfSupply: number | null;
  /** Cash sales behind `daysOfSupply`. */
  supplySales: number | null;
  salesWindowEnd: string | null;
}

export interface ScreenerRisk {
  /** The window's last day. */
  windowEnd: string;
  saleDays: number;
  weeklyVolatility: number | null;
  currentDrawdown: number | null;
  maxDrawdown: number | null;
  historicalVar7d95: number | null;
}

export interface ScreenerRent {
  observedAt: IsoDateString;
  status: "current" | "stale";
  /** Cheapest long-lease daily rent ask over Youpin's sale ask. */
  longRentPerYoupinAsk: number;
  shortRentPerYoupinAsk: number | null;
  rentalListings: number;
  youpinAskUsdMicros: number;
}

export interface ScreenerMissing {
  factor: ScreenerFactor;
  /**
   * `no_data`: the input has no row for the item. `not_per_phase`: the input is
   * kept per Steam name or Youpin template, so a Doppler phase has none.
   * `input_unavailable`: the input could not be read for this build.
   * `not_in_plan`: the key's plan does not include it. `not_for_game`: the game
   * has no such input, as Rust has no sell speed, price moves or rent.
   */
  reason:
    | "no_data"
    | "not_per_phase"
    | "input_unavailable"
    | "not_in_plan"
    | "not_for_game";
}

/**
 * One CS2 or Rust item with a cash ask. A null factor is named in `missing`
 * with the reason. Rust rows have `exterior: "NOT_APPLICABLE"` and null
 * `weaponName` and `rarity`.
 */
export interface ScreenerRow {
  canonicalItemId: string;
  marketHashName: string;
  /** Empty unless Doppler. */
  phase: string;
  itemType: ScreenerItemType;
  weaponName: string | null;
  rarity: string | null;
  exterior: ScreenerExterior;
  isStatTrak: boolean;
  bestAsk: ScreenerBestAsk;
  sales: ScreenerSales | null;
  sellSpeed: ScreenerSellSpeed | null;
  move1d: ScreenerMove | null;
  move7d: ScreenerMove | null;
  supply: ScreenerSupply | null;
  risk: ScreenerRisk | null;
  rent: ScreenerRent | null;
  missing: ScreenerMissing[];
}

export interface ScreenerInput {
  input:
    | "asks"
    | "sales"
    | "sellSpeed"
    | "move1d"
    | "move7d"
    | "supply"
    | "risk"
    | "rent";
  /** Null when the input could not be read for this build. */
  asOf: string | null;
  /** Rows holding the factor. */
  rows: number;
}

export interface ScreenerExcluded {
  filter: string;
  /** Rows the filter left out for having no value, over the whole table. */
  rows: number;
}

/** `GET /v2/screener`. */
export interface ScreenerResponse {
  game: Game;
  /** When the table was built. */
  builtAt: IsoDateString;
  /** Rows in the table. */
  rows: number;
  inputs: ScreenerInput[];
  /** Rows matching every filter. */
  matched: number;
  excluded: ScreenerExcluded[];
  sort: ScreenerSort;
  order: "asc" | "desc";
  items: ScreenerRow[];
  /** Null on the last page. */
  nextCursor: string | null;
  method: string[];
}
