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
}

export interface PricingListingsParams {
  /** Max listing samples to return (1–2000, default 500). */
  limit?: number;
  markets?: KnownMarket[];
}

export interface PricingListing {
  listingId: string | null;
  market: string;
  price: Cents;
  currency: "USD";
  floatValue: number | null;
  paintSeed: number | null;
  paintIndex: number | null;
  inspectLink: string | null;
  stickers: unknown[];
  isStatTrak: boolean;
  fetchedAt: IsoDateString;
  /** `listing` for a single listing, `ask` for a market's lowest-ask row. */
  priceKind?: "ask" | "listing";
  purchasable?: boolean;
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
  calculatedAt: IsoDateString;
}
