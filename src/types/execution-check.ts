import type { Game } from "./games";
import type { Cents, IsoDateString } from "./shared";

export type ExecutionSide = "buy" | "sell";

/** A price in another currency, converted to USD at the rate of `executedAt`'s UTC day. */
export interface ExecutionFillPrice {
  /** One unit, as a decimal string such as `"13.10"`. */
  amount: string;
  /** ISO 4217, such as `EUR` or `CNY`. */
  currency: string;
}

/** One of your fills. Send exactly one of `priceUsdCents` and `price`; a fill with both or neither comes back `invalid`. */
export interface ExecutionFill {
  /** The exact market hash name, slug or canonical item id, tried in that order. */
  item: string;
  side: ExecutionSide;
  /** A SkinPricer market id such as `dmarket`. Without it the fill is still scored and `venueQuote` is null. */
  venue?: string | null;
  /** One unit in USD cents: what a buyer paid, or the sale price before fees. */
  priceUsdCents?: Cents | null;
  price?: ExecutionFillPrice | null;
  /** Defaults to 1. */
  quantity?: number;
  /** ISO 8601, within the last 90 days. */
  executedAt: IsoDateString;
  /** Your own id for the fill, returned with its result. Up to 128 characters. */
  reference?: string | null;
}

export interface ExecutionCheckParams {
  game: Game;
  /** 1 to 2,000 fills. */
  fills: readonly ExecutionFill[];
}

export interface ExecutionBestAsk {
  market: string;
  priceCents: Cents;
}

export interface ExecutionBestBid {
  market: string;
  priceCents: Cents;
  /** After the venue's seller fees, under the API key's fee profile when it has one. Null where the venue's seller net is not modelled. */
  netCents: Cents | null;
}

/** The fill venue's own lowest ask and highest bid in the bucket. */
export interface ExecutionVenueQuote {
  askCents: Cents | null;
  bidCents: Cents | null;
}

/** Cash listing sales of the item within one hour either side of `executedAt`. */
export interface ExecutionSaleMedian {
  /** Null below 3 sales. */
  priceCents: Cents | null;
  saleCount: number;
}

/**
 * Why a fill was not scored. `float_sensitive`: a CS2 item whose sales differ
 * by float too much to compare a copy with the cheapest ask.
 * `no_quote_in_bucket`: no cash ask (buy) or servable cash bid (sell) in the bucket.
 */
export type ExecutionUnscoredReason =
  | "invalid"
  | "unknown_item"
  | "ambiguous_item"
  | "too_old"
  | "no_fx_rate"
  | "float_sensitive"
  | "no_quote_in_bucket";

/** One fill, compared with the 10-minute UTC bucket that holds `executedAt`. */
export interface ExecutionCheckResult {
  reference: string | null;
  canonicalItemId: string | null;
  marketHashName: string | null;
  side: ExecutionSide | null;
  venue: string | null;
  quantity: number | null;
  /** One unit, as sent or converted; null when it could not be read or converted. */
  priceUsdCents: Cents | null;
  executedAt: IsoDateString | null;
  /** Start of the 10-minute bucket. */
  bucket: IsoDateString | null;
  /** The lowest ask of a cash venue in the bucket. */
  bestAsk: ExecutionBestAsk | null;
  /** The highest servable cash bid in the bucket. Null without a best ask. */
  bestBid: ExecutionBestBid | null;
  /** Null without a venue or without its quotes. */
  venueQuote: ExecutionVenueQuote | null;
  /** Venues with an ask or a bid in the bucket. */
  venuesInBucket: number;
  saleMedian: ExecutionSaleMedian | null;
  /** Basis points from the best price on the fill's side: positive when a buy paid more than the best ask or a sell got less than the best bid. Null, never 0, when unscored. */
  vsBestBps: number | null;
  /** The same against the sale median; null when unscored or without a median. */
  vsSaleMedianBps: number | null;
  /** Null when scored. */
  unscoredReason: ExecutionUnscoredReason | null;
  message: string | null;
}

/** One venue and side, over the fills with a price. */
export interface ExecutionCheckTotals {
  venue: string | null;
  side: ExecutionSide;
  /** Fills with a price. */
  fills: number;
  scoredFills: number;
  quantity: number;
  /** Price times quantity. */
  volumeUsdCents: Cents;
  medianVsBestBps: number | null;
  p90VsBestBps: number | null;
  /** Paid above the best ask (buys) or left below the best bid (sells), times quantity, over the scored fills. A fill better than the best adds nothing. */
  overBestCents: Cents;
}

/** `POST /v2/execution-check`. */
export interface ExecutionCheckResponse {
  game: Game;
  checkedAt: IsoDateString;
  /** One result per fill, in the order sent. */
  results: ExecutionCheckResult[];
  totals: ExecutionCheckTotals[];
}
