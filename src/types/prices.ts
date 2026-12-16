import type { Game } from "./games";
import type { LastKnown } from "./pricing";
import type {
  BuyerCostStatus,
  Cents,
  Currency,
  IsoDateString,
  LatestBestPrice,
  PriceFx,
  PayWith,
  PriceLevel,
  SourceTimeKind,
  ValueKind,
} from "./shared";

export interface LatestPricesParams {
  game: Game;
  /** Serve prices in this currency instead of USD cents; see {@link PriceFx}. */
  currency?: Currency;
  /** `priceLevels` adds the {@link PriceLevel} fields to every `markets[]` and `buyOrders[]` point. */
  include?: "priceLevels";
  /** ETag from the preceding snapshot of the same currency and `include`. HTTP 304 returns null. */
  ifNoneMatch?: string;
}

/** Fields shared by every quote in the all-item snapshot. The {@link PriceLevel} fields come only with `include: "priceLevels"`. */
export interface LatestPricePoint extends PriceLevel {
  market: string;
  price: Cents;
  /** When the price was last read or confirmed still current. Not the age of the data. */
  fetchedAt: IsoDateString;
  /** Whether the quote was older than 30 minutes when the snapshot was built. */
  isStale: boolean;
  /** Source price in minor units of `originalCurrency`, before conversion and fees. */
  originalPriceCents?: number;
  originalCurrency?: string;
  /** When the source produced this data. Absent when unknown. */
  sourceUpdatedAt?: IsoDateString;
}

export interface LatestPriceAskPoint extends LatestPricePoint {
  quoteSize: number;
  /** True for a placeholder ask far above the corroborated cheaper asks. It is still a real listing. */
  outlier?: boolean;
  /** Present, and false, only when the ask cannot be bought now. */
  purchasable?: false;
}

export interface LatestPriceBidPoint extends LatestPricePoint {
  /** Null when unknown, which is not zero. */
  quoteSize: number | null;
  /** Quantity across bid price levels. Null when unknown. */
  totalQuantity: number | null;
  totalOrdersCount?: number;
  /** False when the source's book was read only in part, so quantities are lower bounds. */
  orderBookComplete?: boolean;
  sourceTimeKind?: SourceTimeKind;
  /** Age of the source's data when it was read, in seconds. */
  sourceAgeSeconds?: number;
  valueKind?: ValueKind;
}

export interface LatestPriceItem {
  /** Market hash name. */
  name: string;
  canonicalItemId: string;
  bestAsk: LatestBestPrice | null;
  /** Best bid among markets that pay out in cash. */
  bestBid: LatestBestPrice | null;
  markets: LatestPriceAskPoint[];
  buyOrders: LatestPriceBidPoint[];
}

/** `GET /v2/prices/latest`: every item of one game that has a servable quote. */
export interface LatestPricesResponse {
  /** When the oldest read in the snapshot started. A quote's `fetchedAt` can be later. */
  generatedAt: IsoDateString;
  game: Game;
  /** Currency of every price: USD, or the requested currency. */
  currency: Currency;
  /** Present only when `currency` is not USD. */
  fx?: PriceFx;
  /** Ordered by `canonicalItemId`. */
  items: LatestPriceItem[];
  itemCount: number;
  /** CS2 only: version of the model behind `buyerTerms`. */
  buyerCostModelVersion?: string;
  /** CS2 only: buyer terms by market, for every market with an ask in `markets[]`. An ask's buyer cost is its price unless its market's `buyerCostStatus` is `unavailable`. */
  buyerTerms?: Record<string, LatestPriceBuyerTerms>;
}

/** The buyer terms every CS2 ask on one market shares. */
export interface LatestPriceBuyerTerms {
  buyerCostStatus: BuyerCostStatus;
  payWith: PayWith;
}

export interface OutOfStockParams {
  game: Game;
  /** 1–5000, default 1000. */
  limit?: number;
  /** 0–100000, default 0. */
  offset?: number;
}

export interface OutOfStockItem {
  canonicalItemId: string;
  /** Market hash name. */
  name: string;
  /** The live best cash bid, as in {@link LatestPriceItem}. */
  bestBid: LatestBestPrice | null;
  /** Every live bid, Steam Wallet and trade-credit bids included. */
  buyOrders: LatestPriceBidPoint[];
  lastKnown: LastKnown;
}

/**
 * `GET /v2/prices/out-of-stock`: every item of one game with no live ask on
 * any market and at least a bid, a past ask or a recent sale.
 */
export interface OutOfStockResponse {
  game: Game;
  /** `generatedAt` of the snapshot that found these items with no ask. */
  snapshotGeneratedAt: IsoDateString;
  /** When the list was built, about every 10 minutes. */
  builtAt: IsoDateString;
  /** Items in the whole list. */
  total: number;
  offset: number;
  limit: number;
  items: OutOfStockItem[];
}

export interface PricesRollingParams {
  game: Game;
  /** ETag of a file you already hold. HTTP 304 returns null. */
  ifNoneMatch?: string;
}

/**
 * `complete`: the window lies inside what is captured for the source.
 * `lower_bound`: the source was watched for the whole window, but markets do
 * not report every sale. `partial_window`: the window starts before capture
 * began, so it holds only what the market's history still returned.
 */
export type RollingCompleteness = "complete" | "lower_bound" | "partial_window";

export interface RollingWindow {
  /** Days with an ask, sales or units, as the row's `countBasis` says. */
  count: number;
  /** The native median in the row's `currency`, as exact decimal text. Null is unknown, not zero. */
  median: string | null;
  /** The median in USD cents at the rate of `fxDate`. Null without a value or a rate. */
  usdCentsMedian: Cents | null;
  completeness: RollingCompleteness;
}

export type RollingAskWindow = "7d" | "30d" | "90d";
export type RollingSaleWindow = RollingAskWindow | "180d" | "365d";

interface RollingRowBase {
  game: Game;
  /** The last closed UTC day every window includes, `YYYY-MM-DD`. */
  windowEnd: string;
  itemId: string | null;
  itemName: string | null;
  phase: string | null;
  paintIndex: number | null;
  market: string;
  currency: string;
  /** The UTC day of the rate a non-USD median was converted at. */
  fxDate: string | null;
}

/** One market's daily lowest asks: each window is the median of those days. */
export interface RollingAskRow extends RollingRowBase {
  kind: "ask";
  evidence: "quotes";
  basis: "daily_lowest_ask";
  countBasis: "days";
  lanes: null;
  side: null;
  economicBasis: null;
  windows: Record<RollingAskWindow, RollingWindow>;
}

/** One market lane group and side: each window is the exact median of its sales. */
export interface RollingSalesRow extends RollingRowBase {
  kind: "sale";
  evidence: "sales";
  basis: "sale_prices";
  countBasis: "sales";
  lanes: string[];
  side: string;
  economicBasis: string;
  windows: Record<RollingSaleWindow, RollingWindow>;
}

/** A market's own median series: each window is the unit-weighted median of its points. */
export interface RollingPointsRow extends RollingRowBase {
  kind: "sale";
  evidence: "points";
  basis: "unit_weighted_point_medians";
  countBasis: "units";
  lanes: string[];
  side: null;
  economicBasis: string;
  windows: Record<RollingSaleWindow, RollingWindow>;
}

/**
 * One line of the rolling statistics file. Markets and evidence are never
 * combined; an item or market without a row is unknown.
 */
export type PricesRollingRow =
  | RollingAskRow
  | RollingSalesRow
  | RollingPointsRow;

export interface PricesRollingFile {
  /** Send it as `ifNoneMatch` to skip an unchanged file. */
  etag: string | null;
  /** The last closed UTC day the windows include. */
  windowEnd: string | null;
  /** Archive receipts after this time are not in the file. */
  receivedThrough: IsoDateString | null;
  rows: PricesRollingRow[];
}

export interface PricesDailyParams {
  game: Game;
  /** A closed UTC day, `YYYY-MM-DD`: yesterday or earlier. */
  date: string;
  /** ETag of a file you already hold. HTTP 304 returns null. */
  ifNoneMatch?: string;
}

/**
 * One line of the daily closing quotes file: one item on one market. Every
 * field is present; null is unknown, never zero. Prices are whole USD cents.
 */
export interface PricesDailyRow {
  /** The UTC day, `YYYY-MM-DD`. */
  date: string;
  game: Game;
  itemId: string;
  itemName: string;
  /** The CS2 variant, such as a Doppler phase, when the market name covers several. */
  phase: string | null;
  market: string;
  /** The day's lowest ask. */
  askLowUsdCents: Cents | null;
  /** The lowest ask in the day's last 10-minute interval that had one. */
  askCloseUsdCents: Cents | null;
  /** The start of that interval. */
  askCloseAt: IsoDateString | null;
  /** The highest listing count seen that day. */
  askListings: number | null;
  /** The day's highest bid. */
  bidHighUsdCents: Cents | null;
  /** The highest bid in the day's last 10-minute interval that had one. */
  bidCloseUsdCents: Cents | null;
  bidCloseAt: IsoDateString | null;
}

export interface PricesDailyFile {
  /** Send it as `ifNoneMatch` to skip an unchanged file. */
  etag: string | null;
  /** The ETag without quotes: the day's `version` in the list of days. */
  version: string | null;
  /** False until the day is confirmed, about 25 hours after it ends. */
  final: boolean;
  rows: PricesDailyRow[];
}

export interface PricesDailyDaysParams {
  game: Game;
  /** First UTC day to list, `YYYY-MM-DD`. Defaults to the first. */
  from?: string;
  /** Last UTC day to list, `YYYY-MM-DD`. Defaults to the latest. */
  to?: string;
  /** ETag of a list you already hold. HTTP 304 returns null. */
  ifNoneMatch?: string;
}

/** One market's lines in a day's file. */
export interface PricesDailyMarket {
  market: string;
  /** Lines with an ask. */
  asks: number;
  /** Lines with a bid. */
  bids: number;
  /**
   * UTC hours of the day, 0 to 24, with at least one reading from the market.
   * Null when unknown. A missing hour is not proof the market was down.
   */
  hoursWithReadings: number | null;
}

export interface PricesDailyDay {
  /** `YYYY-MM-DD`. */
  date: string;
  /** Changes only when the file's content does. */
  version: string;
  final: boolean;
  /** Lines in the file. */
  rows: number;
  /** Size of the gzip file. */
  bytes: number;
  /** When this version was built. */
  generatedAt: IsoDateString;
  markets: PricesDailyMarket[];
}

export interface PricesDailyDaysResponse {
  game: Game;
  /** Oldest first. */
  days: PricesDailyDay[];
}

export type LatestPricesFeedSide = "ask" | "bid";

/** Which changes a change feed sends. Every field left out selects everything. */
export interface LatestPricesFeedFilter {
  /** Changes to `markets` and `buyOrders` of these markets only. */
  markets?: string[];
  /** canonicalItemIds, at most 1,000. */
  items?: string[];
  /** `ask` covers `markets` and `bestAsk`, `bid` covers `buyOrders` and `bestBid`. */
  sides?: LatestPricesFeedSide[];
  /** Whether `bestAsk` and `bestBid` changes are sent. Defaults to true without `markets`, false with it. */
  best?: boolean;
}

export interface LatestPricesChangesParams extends LatestPricesFeedFilter {
  game: Game;
  /** The ETag of a default `latestAll()` snapshot, or the `to` of the last link applied. */
  since: string;
}

interface LatestPricesChangeBase {
  /** `<chain>:<seq>:<index>`, the same in every replay and under every filter. */
  id: string;
  /** canonicalItemId of the item. */
  item: string;
}

/** One replaced field of one item. A null value removes it; a null name removes the item. */
export type LatestPricesChange = LatestPricesChangeBase &
  (
    | { field: "name"; value: string | null }
    | { field: "bestAsk" | "bestBid"; value: LatestBestPrice | null }
    | { field: "markets"; market: string; value: LatestPriceAskPoint | null }
    | { field: "buyOrders"; market: string; value: LatestPriceBidPoint | null }
  );

/** Every change between two consecutive published snapshots. */
export interface LatestPricesLink {
  type: "link";
  game: Game;
  seq: number;
  /** The snapshot version this link applies to. */
  from: string;
  /** The snapshot version this link produces: the next cursor. */
  to: string;
  /** `generatedAt` of the snapshot `to`. */
  generatedAt: IsoDateString;
  /** The snapshot's top-level fields other than `generatedAt`, `game`, `items` and `itemCount`, when they changed. */
  envelope?: Record<string, unknown>;
  changes: LatestPricesChange[];
}

/** `GET /v2/prices/latest/changes`: at most 20 links after `since`. */
export interface LatestPricesChangesResponse {
  game: Game;
  since: string;
  /** The cursor after the last link returned. */
  head: string;
  /** False while more links follow: call again with `head`. */
  complete: boolean;
  retentionSeconds: number;
  links: LatestPricesLink[];
}

/** Why a feed sent a reset: the cursor cannot be resumed and a new snapshot is needed. */
export type LatestPricesFeedResetReason =
  | "cursor_unknown"
  | "chain_break"
  | "gap";

/** The first `prices.stream()` message after a resumable `since`. */
export interface LatestPricesHello {
  type: "hello";
  game: Game;
  since: string;
  /** The cursor after the last link already waiting to be sent. */
  head: string;
  retentionSeconds: number;
  /** The filter the socket applies; null where it selects everything. */
  filter: {
    markets: string[] | null;
    /** How many items are selected. */
    items: number | null;
    sides: LatestPricesFeedSide[] | null;
    best: boolean;
  };
}

/** Sent before the socket closes with code 4009: load a new snapshot. */
export interface LatestPricesReset {
  type: "reset";
  game: Game;
  reason: LatestPricesFeedResetReason;
}

/** A message of the `prices.stream()` WebSocket; narrow on `type`. */
export type LatestPricesStreamMessage =
  | LatestPricesHello
  | LatestPricesLink
  | LatestPricesReset;
