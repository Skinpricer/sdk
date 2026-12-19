import type { Cents, IsoDateString } from "./shared";
import type { DopplerPhase } from "./inventory";
import type { ListingStickerCraftTag, ListingStickerValue } from "./pricing";

export interface AuctionsEndingParams {
  /** Auctions ending within this many hours, 1 to 24. Defaults to 24. */
  hours?: number;
  /** An exact CS2 market hash name, without a Doppler phase. */
  item?: string;
  /** Lowest current price: the top bid, or the starting price before the first bid. */
  minPriceCents?: Cents;
  /** Highest current price, as `minPriceCents`. */
  maxPriceCents?: Cents;
  phase?: DopplerPhase;
  /** The seed's pattern class from the game files, or the seed premium's fitted class, case-insensitive. */
  patternClass?: string;
  /** Only copies whose float ranks at or below this among the copies of the item seen (1 is the lowest float). */
  maxFloatRank?: number;
  /** Only copies whose stickers carry this craft tag. */
  craftTag?: ListingStickerCraftTag;
  /** 1 to 500. Defaults to 100. */
  limit?: number;
}

export interface AuctionsEndingResponse {
  feed: AuctionFeed;
  /** Auctions matching the filters before the limit. */
  matched: number;
  /** Soonest end first. */
  auctions: EndingAuction[];
}

export interface AuctionFeed {
  polledAt: IsoDateString | null;
  /** Every auction ending before this was listed by the last poll; null when it read the whole feed or no poll has run. */
  coveredUntil: IsoDateString | null;
  feedExhausted: boolean;
}

export interface EndingAuction {
  /** CSFloat's listing id. */
  listingId: string;
  url: string;
  marketHashName: string;
  canonicalItemId: string | null;
  float: number | null;
  paintSeed: number | null;
  phase: string | null;
  patternClass: string | null;
  floatRank: number | null;
  /** Copies `floatRank` counts among. */
  floatRankOf: number | null;
  stickers: AuctionSticker[];
  /** The applied stickers at their cash asks, with craft tags. */
  stickerValue: ListingStickerValue | null;
  charms: AuctionCharm[];
  /** The top bid; null before the first bid. */
  currentBidCents: Cents | null;
  /** Null when CSFloat does not state it. */
  bidCount: number | null;
  /** The starting price. */
  reservePriceCents: Cents | null;
  minNextBidCents: Cents | null;
  endsAt: IsoDateString;
  /** When the poll last listed the auction. */
  seenAt: IsoDateString;
  /** Null for a minute or two after the auction first enters the 24-hour window, until it is valued. */
  estimate: AuctionEstimate | null;
}

export interface AuctionSticker {
  name: string;
  slot: number;
  wear: number | null;
}

export interface AuctionCharm {
  name: string;
  pattern: number | null;
}

/**
 * Why `estimateCents` is null. `no_premium`: no float or seed premium is
 * published for the copy; `plainPriceCents` is still the plain copy's price.
 */
export type AuctionEstimateReason =
  | "item_not_found"
  | "no_plain_price"
  | "no_premium";

/** Taken once, when the auction first enters the 24-hour window. */
export interface AuctionEstimate {
  estimatedAt: IsoDateString;
  /** `plainPriceCents` plus the larger of `floatPremium` and `seedPremium`, never their sum. Null with `estimateReason`. */
  estimateCents: Cents | null;
  estimateReason: AuctionEstimateReason | null;
  /** The plain copy's price the premiums apply to, as `POST /v2/inventory/copies` prices it. */
  plainPriceCents: Cents | null;
  appliedPremium: "float" | "seed" | null;
  floatPremium: AuctionPremium | null;
  /** Why `floatPremium` is null, as `POST /v2/inventory/copies` reports it. */
  floatPremiumReason: string | null;
  seedPremium: AuctionSeedPremium | null;
  /** Why `seedPremium` is null, as `POST /v2/inventory/copies` reports it. */
  seedPremiumReason: string | null;
}

export interface AuctionPremium {
  /** What the attribute adds to `plainPriceCents`. */
  premiumCents: Cents;
  multiplier: number;
  /** Sales behind the premium. */
  comparableSaleCount: number;
}

export interface AuctionSeedPremium extends AuctionPremium {
  /** The fitted pattern class the premium pools, if any. */
  patternClass: string | null;
}

/**
 * `low_float`: within 0.01 of its wear's lowest float. `premium_pattern`: a
 * seed in one of the item's pattern tiers. `doppler_gem`: Ruby, Sapphire,
 * Black Pearl or Emerald. `sticker_craft`: 4 or more stickers. `plain`: none
 * of these.
 */
export type AuctionKind =
  | "low_float"
  | "premium_pattern"
  | "doppler_gem"
  | "sticker_craft"
  | "plain";

export interface AuctionResultsResponse {
  marketHashName: string;
  from: IsoDateString;
  to: IsoDateString;
  kinds: AuctionKindSummary[];
  /** Newest first. */
  sales: AuctionResultSale[];
}

export interface AuctionResultSale {
  /** CSFloat's listing id. */
  listingId: string;
  soldAt: IsoDateString;
  /** Final price. */
  priceCents: Cents;
  phase: string | null;
  float: number | null;
  paintSeed: number | null;
  stickerCount: number | null;
  kinds: AuctionKind[];
  /** The item's CSFloat buy-now median over the 7 days before the sale day; null under 5 sales. */
  buyNowMedianCents: Cents | null;
  buyNowSaleCount: number;
  /** `priceCents / buyNowMedianCents`. */
  ratio: number | null;
}

export interface AuctionKindSummary {
  kind: AuctionKind;
  /** Auction sales of this kind. */
  sales: number;
  /** Of those, sales with a buy-now median to compare with. */
  compared: number;
  medianRatio: number | null;
  p90Ratio: number | null;
  /** Share of compared sales above 1.5 times the buy-now median. */
  shareOver150Pct: number | null;
}
