import type { Game } from "./games";
import type { ListingStickerCraftTag } from "./pricing";
import type { Cents, IsoDateString } from "./shared";

export type SalesStreamLane = "feed" | "history";

export interface SalesStreamParams {
  game: Game;
  /** The last cursor processed with these filters. */
  after?: string;
  markets?: string[];
  /** Defaults to sale feeds. Include `history` for sales first seen in market history. */
  lanes?: SalesStreamLane[];
  /** Excludes sales without a USD price. */
  minPriceCents?: Cents;
}

export interface SalesStreamChangesParams extends SalesStreamParams {
  /** Sales per page, 1 to 1000. Free and Developer always use 1000. */
  limit?: number;
}

/** A sale in receipt order, which can differ from the order of `soldAt`. */
export interface SalesStreamSale {
  /** Stream position. A repeated id is the same sale. */
  id: string;
  game: Game;
  market: string;
  lane: SalesStreamLane;
  saleKey: string;
  /** Zero-based index among equal sales reported together with the same saleKey. */
  occurrence: number;
  canonicalItemId: string | null;
  marketHashName: string;
  phase: string | null;
  paintIndex: number | null;
  /** The market's exact price in its own currency. */
  price: { amount: string; currency: string };
  usdCents: Cents | null;
  usdBasis: "native" | "venue" | "fx" | null;
  quantity: number | null;
  side: "sell_listing" | "buy_order" | "unknown";
  soldAt: IsoDateString;
  /** For `observed_receipt` the market supplies no time and soldAt is receivedAt. */
  timeBasis:
    | "provider_utc"
    | "provider_unix_seconds"
    | "provider_label_unresolved_offset"
    | "observed_receipt";
  receivedAt: IsoDateString;
  floatValue: number | null;
  paintSeed: number | null;
}

export interface SalesStreamChangesResponse {
  game: Game;
  after: string | null;
  /** The last sale considered, including sales skipped by the filter. */
  cursor: string;
  complete: boolean;
  retentionSeconds: number;
  sales: SalesStreamSale[];
}

export interface SalesStreamHello {
  type: "hello";
  game: Game;
  after: string | null;
  /** Newest sale held when the socket opened, before any replay. */
  head: string | null;
  filter: {
    markets: string[] | null;
    lanes: SalesStreamLane[];
    minPriceCents: Cents | null;
  };
  retentionSeconds: number;
}

export interface SalesStreamSalesMessage {
  type: "sales";
  game: Game;
  cursor: string;
  sales: SalesStreamSale[];
}

/** Advances the cursor even when no sales match the filter. */
export interface SalesStreamCursorMessage {
  type: "cursor";
  game: Game;
  cursor: string;
}

export interface SalesStreamReset {
  type: "reset";
  game: Game;
  reason: "cursor_expired";
}

export type SalesStreamMessage =
  | SalesStreamHello
  | SalesStreamSalesMessage
  | SalesStreamCursorMessage
  | SalesStreamReset;

export interface SalesDailyParams {
  game: Game;
  /** A closed UTC day, `YYYY-MM-DD`: yesterday or earlier. */
  date: string;
  /** ETag of a file you already hold. HTTP 304 returns null. */
  ifNoneMatch?: string;
}

/**
 * One line of the daily sales file. Every field is present; null is unknown,
 * never zero. An item or market without a row is unknown for the day.
 */
export interface SalesDailyRow {
  /** The UTC day, `YYYY-MM-DD`. */
  date: string;
  game: Game;
  /** The item's title as the market reported it. */
  itemName: string;
  phase: string | null;
  paintIndex: number | null;
  /** The catalog item id when exactly one item matches `itemName`. */
  itemId: string | null;
  market: string;
  /** The market's lanes in this row. Several when the market's sale feeds are merged. */
  lanes: string[];
  /** `sales`: counted sales. `points`: the market's own statistics for the day. */
  evidence: "sales" | "points";
  /** Set on `sales` rows. */
  side: string | null;
  /** The market's statistic, set on `points` rows. */
  statistic: string | null;
  /** Point resolutions, set on `points` rows. */
  resolutions: string[] | null;
  /** Number of points, set on `points` rows. */
  points: number | null;
  count: number | null;
  /** What `count` counts. Null exactly when `count` is null. */
  countBasis: "sales" | "units" | null;
  /** The count is a lower bound: the source may have more sales that day. */
  completeness: "lower_bound";
  economicBasis: string;
  currency: string;
  /** Native amounts in `currency`, as exact decimal strings. */
  priceMin: string;
  priceMax: string;
  priceMedian: string | null;
  priceMean: string | null;
  /** USD cents at the historical rate of `fxDate`. Null without a rate. */
  usdCentsMin: Cents | null;
  usdCentsMax: Cents | null;
  usdCentsMedian: Cents | null;
  usdCentsMean: Cents | null;
  fxDate: string | null;
  firstAt: IsoDateString;
  lastAt: IsoDateString;
}

export interface SalesDailyFile {
  /** Send it as `ifNoneMatch` to skip an unchanged file. */
  etag: string | null;
  /**
   * False while the day is provisional. The final build adds late sales and
   * changes the ETag.
   */
  final: boolean;
  /** Archive receipts after this time are not in the file. */
  receivedThrough: IsoDateString | null;
  rows: SalesDailyRow[];
}

/** Venues whose sales name the stickers applied to the sold item. */
export type CraftSaleVenue = "csfloat" | "dmarket";

export interface CraftSalesFilters {
  /** Weapon or item kind, case-insensitive, without StatTrak™, Souvenir or ★: `AK-47`, `Karambit`. */
  weapon?: string;
  /** Exact item name. */
  marketHashName?: string;
  /** Defaults to both venues. */
  markets?: CraftSaleVenue[];
  /** Inclusive start: a date or a timestamp with a zone. Defaults to 90 days before `to`. */
  from?: Date | string;
  /** Exclusive end. Defaults to now. The range spans at most 366 days. */
  to?: Date | string;
  /** 1 to 200, default 50. */
  limit?: number;
  /** `nextCursor` of the previous page. Send the same filters with it. */
  cursor?: string;
}

export interface CraftSalesByStickerParams extends CraftSalesFilters {
  /** A sticker kit id (digits), or part of a sticker or patch name, case-insensitive. */
  sticker: string;
  craftTag?: ListingStickerCraftTag;
  /** The fewest applied stickers that match `sticker`, 1 to 5. */
  slots?: number;
}

export interface CraftSalesByCraftTagParams extends CraftSalesFilters {
  sticker?: undefined;
  craftTag: ListingStickerCraftTag;
  /** Needs `sticker`. */
  slots?: undefined;
}

/** Name `sticker`, `craftTag` or both. */
export type CraftSalesParams =
  | CraftSalesByStickerParams
  | CraftSalesByCraftTagParams;

export interface CraftSaleSticker {
  /** Zero-based slot; null where the venue reports none (DMarket). */
  slot: number | null;
  /** Catalog name, or the venue's name if unmatched. */
  name: string;
  /** 0 is unscraped. Null where the venue does not report it. */
  wear: number | null;
  canonicalItemId: string | null;
  kitId: number | null;
  /** The sticker's value at the sale date. */
  valueUsdCents: Cents | null;
  /**
   * `sale_median_30d`: the median of 3 or more loose sales over the 30 days to
   * the sale day. `cash_ask_low`: otherwise, its lowest cash ask on the sale
   * day or the latest of the 6 days before with one.
   */
  valueBasis: "sale_median_30d" | "cash_ask_low" | null;
}

export interface CraftSaleStickerValue {
  /** The summed sticker values at the sale date. */
  usdCents: Cents;
  /** `includes_ask` when a sticker value is an ask, which can sit well above what it would sell for. */
  basis: "sales" | "includes_ask";
}

/** The price of the same item without known stickers around the sale day. */
export interface CraftSalePlainCopy {
  usdCents: Cents;
  /** The median over the 7 days to the sale day, or 30 days when 7 hold fewer than 3 sales. */
  basis: "sale_median_7d" | "sale_median_30d";
  /** Sales behind the median. */
  sales: number;
}

export interface CraftSale {
  /** Stable id of the sale. */
  id: string;
  itemName: string;
  itemId: string | null;
  slug: string | null;
  /** Doppler phase or gem. */
  phase: string | null;
  venue: CraftSaleVenue;
  soldAt: IsoDateString;
  /** As the venue reported it, `amount` as an exact decimal string. */
  price: { amount: string; currency: string };
  /** At the FX rate of the UTC sale day. */
  usdCents: Cents | null;
  floatValue: number | null;
  paintSeed: number | null;
  /** In slot order where the venue reports slots. */
  stickers: CraftSaleSticker[];
  craftTags: ListingStickerCraftTag[];
  stickerValue: CraftSaleStickerValue | null;
  /** Why `stickerValue` is null. */
  stickerValueReason: "sticker_unmatched" | "sticker_value_unknown" | null;
  plainCopy: CraftSalePlainCopy | null;
  /**
   * `(usdCents - plainCopy.usdCents) / stickerValue.usdCents`: the share of the
   * sticker value paid over a plain copy. Negative when the sale was under it.
   */
  stickerValueShare: number | null;
  /** Why `stickerValueShare` is null. `sticker_value_too_small`: under 100 cents. */
  shareReason:
    | "no_usd"
    | "plain_price_unknown"
    | "sticker_unmatched"
    | "sticker_value_unknown"
    | "sticker_value_too_small"
    | null;
}

export interface CraftRange {
  min: number;
  median: number;
  max: number;
}

export interface CraftSummary {
  /** Null for every matching sale. */
  craftTag: ListingStickerCraftTag | null;
  sales: number;
  /** Distinct skins: one item, float and seed. A sale without a float counts once. */
  copies: number;
  /** Over the sales with a USD value. */
  priceUsdCents: CraftRange | null;
  /** Sales whose share uses sticker values from loose sales only. */
  shareSales: number;
  /** `stickerValueShare` over the `shareSales`. */
  share: CraftRange | null;
}

export interface CraftSalesResponse {
  from: IsoDateString;
  to: IsoDateString;
  /** Sales before this UTC day name no stickers and are not searched. */
  coverageFrom: string;
  /** Over every matching sale, not only this page. */
  summary: { all: CraftSummary; byCraftTag: CraftSummary[] };
  /** Newest first. */
  sales: CraftSale[];
  nextCursor: string | null;
}

/** Name exactly one of `id`, `slug` or `marketHashName`. */
export interface SalesCoverageParams {
  /** Defaults to `cs2`. */
  game?: Game;
  id?: string;
  slug?: string;
  marketHashName?: string;
  /** Defaults to every market with a sale source for the game. */
  markets?: string[];
  /** Inclusive start. Defaults to seven days before `to`; the range spans at most 31 days. */
  from?: string;
  /** Exclusive end. Defaults to now. */
  to?: string;
  /** Latest receipt time to count. Defaults to two minutes ago. */
  receivedThrough?: string;
}

export interface SalesInterval {
  oldest: IsoDateString;
  newest: IsoDateString;
}

export interface SalesObserved {
  count: number;
  unit: "sales" | "points";
  basis: "complete" | "lower_bound";
  interval: SalesInterval | null;
}

/** One source lane of a market's sale archive. */
export interface SalesLaneCoverage {
  market: string;
  lane: string;
  kind: "sale" | "aggregate";
  queryScope: "item" | "market" | "mixed";
  economicBasis: "cash" | "steam_wallet";
  completeResponses: number;
  incompleteResponses: number;
  emptyResponses: number;
  rejectedRows: number;
  truncatedResponses: number;
  strongestCoverage: "unknown" | "partial" | "exhaustive_window";
  completeness: "complete" | "lower_bound";
  coveredInterval: SalesInterval | null;
  latestExhaustiveWindow: { start: IsoDateString; end: IsoDateString } | null;
  latestCompleteReceipt: IsoDateString | null;
  latestIncompleteReceipt: IsoDateString | null;
  receiptAgeSeconds: number | null;
  latestSourceAsOf: IsoDateString | null;
  /** True for the lanes that trades read. */
  selected: boolean;
  observed: SalesObserved;
}

/** The selected lanes of a market read as one series. */
export interface SalesMergedSales {
  lanes: string[];
  strongestCoverage: "unknown" | "partial" | "exhaustive_window";
  completeness: "complete" | "lower_bound";
  observed: SalesObserved;
}

export interface SalesPatternCount {
  /** A {@link PatternClass}, or null for sales without a usable paint seed or finish. */
  patternClass: string | null;
  count: number;
}

export interface SalesMarketCoverage {
  market: string;
  availability: "observed" | "unknown";
  itemNames: string[];
  lanes: SalesLaneCoverage[];
  limitations: (
    | "no_listing_title"
    | "no_acquisition"
    | "no_complete_acquisition"
    | "market_scope_only"
  )[];
  /** Present when trades read more than one lane of the market. */
  mergedSales?: SalesMergedSales;
  /**
   * CS2: sales of the selected lanes by pattern class, each sale once.
   * Absent without a selected lane, for a finish without measured patterns,
   * or when the breakdown is unavailable.
   */
  patternClasses?: SalesPatternCount[];
}

/** `GET /v2/sales/coverage`. Missing evidence is unknown, never zero. */
export interface SalesCoverageResponse {
  success: true;
  data: {
    scope: {
      game: Game;
      canonicalItemId: string;
      markets: string[];
      from: IsoDateString;
      to: IsoDateString;
      receivedThrough: IsoDateString;
      resolutions?: ("hour" | "day" | "week" | "unknown")[];
    };
    coverage: SalesMarketCoverage[];
  };
  pagination: null;
}
