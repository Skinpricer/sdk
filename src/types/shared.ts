/** An ISO-8601 timestamp string. */
export type IsoDateString = string;

/** A monetary value in integer USD cents. */
export type Cents = number;

/** Evidence for a source time: the payload's own timestamp, a `Last-Modified` header, or CDN cache age. */
export type SourceTimeKind = "payload" | "last_modified" | "cdn_age" | "none";

/** `ask` is a market's lowest sell price, `bid` its highest buy order. */
export type QuotePriceKind = "ask" | "bid";

/** What a seller receives when a bid fills: withdrawable cash, Steam Wallet funds, or credit at the venue's own rate. */
export type ValueKind = "cash" | "wallet" | "bot_rate" | "unknown";

/** Whether a sell average and maximum come from the market's own listing statistics or from observed lowest asks. */
export type SellBasis = "listing_statistic" | "lowest_ask";

/** Currencies the v2 price and history reads can serve prices in. */
export type Currency =
  | "USD"
  | "EUR"
  | "GBP"
  | "CHF"
  | "RUB"
  | "PLN"
  | "BRL"
  | "JPY"
  | "NOK"
  | "IDR"
  | "MYR"
  | "PHP"
  | "SGD"
  | "THB"
  | "VND"
  | "KRW"
  | "TRY"
  | "UAH"
  | "MXN"
  | "CAD"
  | "AUD"
  | "NZD"
  | "CNY"
  | "INR"
  | "CLP"
  | "PEN"
  | "COP"
  | "ZAR"
  | "HKD"
  | "TWD"
  | "SAR"
  | "AED"
  | "SEK"
  | "ARS"
  | "ILS"
  | "BYN"
  | "KZT"
  | "KWD"
  | "QAR"
  | "CRC"
  | "UYU"
  | "BGN"
  | "HRK"
  | "CZK"
  | "DKK"
  | "HUF"
  | "RON";

/**
 * The one rate every converted price in a response uses. Each converted amount
 * is the USD-cent value / 100 x `rate`, rounded half up to an integer in the
 * minor unit of `quote`; `stdDev` is rounded to 2 decimals instead. Fields
 * named `...Usd...`, `originalPriceCents` and `originalCurrency` are not
 * converted.
 */
export interface PriceFx {
  base: "USD";
  quote: Currency;
  /** Units of `quote` per 1 USD. */
  rate: number;
  source: string;
  rateTime: IsoDateString | null;
  /** Converted amounts are integers in this many decimal places of `quote`. */
  minorUnitDigits: number;
  rounding: "half_up";
}

/** When the current price level started, and the level before it. Each field is absent when unknown. */
export interface PriceLevel {
  /** When this price was first observed on this market and side: the start of the current price level, not the listing time. */
  priceSince?: IsoDateString;
  /** The price of the level before the current one, on the same market and side. */
  previousPrice?: Cents;
  /** When `previousPrice` was first observed. */
  previousPriceSince?: IsoDateString;
}

export interface MarketPricePoint extends PriceLevel {
  market: string;
  price: Cents;
  currency: string;
  /** Source price in minor units of `originalCurrency`, before conversion and fees. */
  originalPriceCents?: number | null;
  originalCurrency?: string | null;
  /** When the price was last read or confirmed still current. Not the age of the data. */
  fetchedAt: IsoDateString;
  ingestedAt?: IsoDateString;
  /** Count the source reports for this quote. Null when unknown, which is not zero. */
  quoteSize?: number | null;
  /** Quantity across bid price levels. Null when unknown. */
  totalQuantity?: number | null;
  /** Order count across bid price levels, where the source reports one. */
  totalOrdersCount?: number | null;
  /** False when the source's book was read only in part, so quantities are lower bounds. */
  orderBookComplete?: boolean | null;
  ingestLatencyMs?: number;
  isStale?: boolean;
  /** When the source produced this data. Absent or null when unknown. */
  sourceUpdatedAt?: IsoDateString | null;
  sourceTimeKind?: SourceTimeKind;
  /** Age of the source's data when it was read, in seconds. */
  sourceAgeSeconds?: number | null;
  /** True for a placeholder ask left out of the aggregate's average, median and deviation. It is still a real listing. */
  outlier?: boolean;
  priceKind?: QuotePriceKind;
  /** True only for an ask you can buy at now. Always false on a bid. */
  purchasable?: boolean;
  /** Bids only. */
  valueKind?: ValueKind;
}

export interface MarketAskPricePoint extends MarketPricePoint {
  /** CS2 `swapgg` and `itrade` only: the second-cheapest listing as fresh as this ask. Equal to `price` when two listings share the best price. Absent when only one listing is quoted. */
  secondBestPrice?: Cents;
  /** CS2 `swapgg` and `itrade` only: listings as fresh as this ask priced at most 2% above it, this one included. */
  listingsWithin2Percent?: number;
}

export interface AggregatePriceData {
  minPrice: Cents | null;
  maxPrice: Cents | null;
  avgPrice: Cents | null;
  medianPrice: Cents | null;
  stdDev: number | null;
  /** `corroborated_low_cluster` when placeholder asks were left out of the average, median and deviation. */
  basis?: "all_venues" | "corroborated_low_cluster";
  marketCount?: number;
  freshMarketCount?: number;
  listingCount?: number;
  updatedAt: IsoDateString;
  priceKind?: "ask_statistic";
}

/** A best ask or bid in the all-item snapshot. */
export interface LatestBestPrice {
  market: string;
  price: Cents;
  updatedAt: IsoDateString;
  isStale: boolean;
  priceKind?: QuotePriceKind;
  /** True only for an ask you can buy at now. Always false on a bid. */
  purchasable?: boolean;
}

export interface NbboBestPrice extends LatestBestPrice, PriceLevel {}

export interface BestPrice {
  market: string;
  price: Cents;
  updatedAt: IsoDateString;
  isStale: boolean;
  priceKind?: QuotePriceKind;
  /** True only for an ask you can buy at now. Always false on a bid. */
  purchasable?: boolean;
}

export interface PaginationMeta {
  perPage: number;
  currentPage: number;
  from: number;
  to: number;
  total: number;
  lastPage: number;
  prevPage: number | null;
  nextPage: number | null;
}
