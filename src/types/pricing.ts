import type { PatternMeasurements } from "./catalog";
import type { KnownMarket } from "./markets";
import type {
  AggregatePriceData,
  BestAskPrice,
  Cents,
  Currency,
  IsoDateString,
  MarketAskPricePoint,
  MarketPricePoint,
  NbboBestPrice,
  PriceFx,
} from "./shared";

export interface CurrentPriceParams {
  /** Restrict the response to these market ids. */
  markets?: KnownMarket[];
}

/** Current price options of a game-scoped client, which can also convert prices. */
export interface GameCurrentPriceParams extends CurrentPriceParams {
  /** Serve prices in this currency instead of USD cents; see {@link PriceFx}. */
  currency?: Currency;
}

/** `GET /v1/pricing/:marketHashName` (camelCase). */
export interface CurrentPriceResponse {
  canonicalItemId: string;
  name: string;
  aggregate?: AggregatePriceData;
  markets: MarketAskPricePoint[];
  buyOrders?: MarketPricePoint[];
  bestAsk?: BestAskPrice | null;
  bestBid?: NbboBestPrice | null;
  spreadBps?: number | null;
  marketCount?: number;
  freshMarketCount?: number;
  /** CS2 only: version of the model behind `buyerCostCents`, `buyerCostStatus` and `payWith` on the asks. */
  buyerCostModelVersion?: string;
  calculatedAt: IsoDateString;
  /** Present only when `currency` is not USD. */
  fx?: PriceFx;
  /**
   * Present only when none of the included markets has a live ask, so `markets` is empty. Such an
   * item still returns 200; it returns 404 only when it has no live ask, no
   * bid, no past ask and no recent sale.
   */
  lastKnown?: LastKnown;
}

/** The last ask and the last sale on record for an item. Neither is a current price. */
export interface LastKnown {
  /** The most recently seen ask on any market. Null when no market has listed the item. */
  lastAsk: LastAsk | null;
  /** Null when no market reported a sale in the 90 days before its last read within 30 days. */
  lastSale: LastSale | null;
}

export interface LastAsk {
  market: string;
  /** The market's lowest ask when it was last seen, in USD cents or the requested currency's minor units. */
  price: number;
  /** The 10-minute bucket the ask was last seen in, or the start of the UTC day when `resolution` is `1d`. */
  observedAt: IsoDateString;
  resolution: "10m" | "1d";
}

export interface LastSale {
  market: string;
  /** The market's median sale price over `window`, in USD cents or the requested currency's minor units. */
  price: number;
  /** The shortest window of the market's sale history that holds a sale. */
  window: "24h" | "7d" | "30d" | "90d";
  /** Sales in `window`. */
  saleCount: number;
  /** Sales in the 90 days before `snapshotAt`. */
  saleCount90d: number;
  /** When the market's sale history was read. The sales fall in `window` before it. */
  snapshotAt: IsoDateString;
}

export interface PricingListingsParams {
  /** Max listing samples to return (1–2000, default 500). */
  limit?: number;
  markets?: KnownMarket[];
}

/** A sticker or patch applied to a listed item. */
export interface ListingSticker {
  /** Market hash name, e.g. `Sticker | Crown (Foil)`. */
  name: string;
  /** Zero-based slot. */
  slot: number;
  /** Scrape wear in [0, 1], when the market reports it. */
  wear?: number | null;
}

/** A charm or Sticker Slab attached to a listed item. */
export interface ListingCharm {
  name: string;
  /** Zero-based attachment slot. */
  slot: number;
  pattern: number | null;
}

/** `4x`/`5x`: the same sticker in every one of 4 or 5 slots. `same_team`: every sticker is of one tournament team. `holo`, `foil`, `gold`: every sticker has that print. */
export type ListingStickerCraftTag =
  | "4x"
  | "5x"
  | "same_team"
  | "holo"
  | "foil"
  | "gold";

export interface ListingStickerSlotValue {
  slot: number;
  name: string;
  /** Null when the name matches no catalog sticker. */
  canonicalItemId: string | null;
  wear: number | null;
  /** True when wear is above 0. `price` is still the price of a new sticker. */
  scraped: boolean;
  /** `priced`: a fresh cash ask exists. `unpriced`: a catalog sticker without one. `unmatched`: no catalog sticker. */
  status: "priced" | "unpriced" | "unmatched";
  /** Best fresh cash ask across markets; null unless `priced`. */
  price: Cents | null;
  market: string | null;
  quoteAgeSeconds: number | null;
  /**
   * The share of a new sticker's price this scraped copy is worth, from
   * `stickers.scrape()`: 1 when wear is 0 or unknown, null when the slot has no
   * price or its scrape and price band have no published factor. Absent on
   * older copy checks.
   */
  scrapeFactor?: number | null;
}

/** What the applied stickers and patches cost to buy new today, from fresh cash asks. */
export interface ListingStickerValue {
  /** Sum of the priced slots. Scraped stickers are not discounted. */
  totalCents: Cents;
  /** The part of `totalCents` from slots with wear above 0. */
  scrapedTotalCents: Cents;
  /**
   * `totalCents` with each priced slot times its `scrapeFactor`, rounded to the
   * cent. A slot whose factor is null counts at full price. Absent on older
   * copy checks.
   */
  scrapeAdjustedTotalCents?: Cents;
  /** True when a slot is unpriced or unmatched, so `totalCents` leaves it out. */
  partial: boolean;
  craftTags: ListingStickerCraftTag[];
  /** One entry per applied sticker or patch, in slot order. */
  slots: ListingStickerSlotValue[];
}

/** CS2 listings carry the pattern measurements of their paint seed. */
export interface PricingListing extends PatternMeasurements {
  listingId: string | null;
  market: string;
  price: Cents;
  currency: "USD";
  /** `price` in the market's own currency and minor unit, before conversion. */
  originalPriceCents: number | null;
  originalCurrency: string | null;
  floatValue: number | null;
  paintSeed: number | null;
  paintIndex: number | null;
  inspectLink: string | null;
  listingUrl: string | null;
  stickers: ListingSticker[];
  charms: ListingCharm[];
  /** CS2 only. Null when the listing has no stickers, and on `ask` rows. */
  stickerValue: ListingStickerValue | null;
  isStatTrak: boolean;
  fetchedAt: IsoDateString;
  isStale: boolean;
  /** `listing` for a single listing, `ask` for a market's lowest-ask row. */
  priceKind?: "ask" | "listing";
  purchasable?: boolean;
}

/** A listing of a pattern tier of the requested item. */
export interface PricingTierListing extends PricingListing {
  tierName: string;
  /** 1 is the rarest pattern group. */
  tierLevel: number;
  tierCanonicalItemId: string;
  tierMarketHashName: string;
}

export interface PricingListingFloatCoverage {
  coverage: "none" | "partial" | "complete";
  sampledListings: number;
  listingsWithFloat: number;
  marketsWithFloat: string[];
  marketsWithoutFloat: string[];
}

export interface PricingListingObservedFloatSource {
  market: string;
  price: Cents;
  fetchedAt: IsoDateString;
  isStale: boolean;
}

export interface PricingListingFloatSummary {
  observed: number;
  itemMin: number | null;
  itemMax: number | null;
  observedSource: PricingListingObservedFloatSource;
}

/** `GET /v1/pricing/:marketHashName/listings` (camelCase). */
export interface PricingListingsResponse {
  marketHashName: string;
  canonicalItemId: string;
  totalListings: number;
  sampledListings: number;
  floatCoverage: PricingListingFloatCoverage;
  floatSummary: PricingListingFloatSummary | null;
  listings: PricingListing[];
  tierListings: PricingTierListing[];
  calculatedAt: IsoDateString;
}
