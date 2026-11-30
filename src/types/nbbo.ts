import type { KnownMarket } from "./markets";
import type {
  Cents,
  Currency,
  IsoDateString,
  NbboBestPrice,
  PriceFx,
  QuotePriceKind,
  ValueKind,
} from "./shared";

/** How well the fees on one side of the trade are known. With `unknown`, an ask's `appliedFeeBps` is null and a bid assumes a default commission. */
export type FeeStatus = "complete" | "partial" | "unknown";

export interface NbboParams {
  /** Canonical item id. Provide this or `marketHashName`. */
  id?: string;
  /** Market hash name. */
  marketHashName?: string;
  markets?: KnownMarket[];
}

/** NBBO options of a game-scoped client, which can also convert prices. */
export interface GameNbboParams extends NbboParams {
  /** Serve prices in this currency instead of USD cents; see {@link PriceFx}. */
  currency?: Currency;
}

/** Fee-aware, executability-ranked best price for one side. Ask `price` is the total a buyer pays; bid `price` is the net a seller receives after fees. */
export interface ExecutionAdjustedBestPrice {
  market: string;
  price: Cents;
  rawPrice: Cents;
  /** `rawPrice` in minor units of `originalCurrency`, before conversion and fees. Null when the market reports USD without a native amount. */
  originalPriceCents?: number | null;
  originalCurrency?: string | null;
  /** Null on an ask when `feeStatus` is `unknown`. */
  appliedFeeBps: number | null;
  /** Null rather than zero when the market is not in the fee model. */
  withdrawalFlatUsdCents?: Cents | null;
  feeStatus?: FeeStatus;
  feeModelVersion?: string;
  executability: number;
  updatedAt: IsoDateString;
  isStale: boolean;
  reasons: string[];
  priceKind?: QuotePriceKind;
  /** True only for an ask you can buy at now. Always false on a bid. */
  purchasable?: boolean;
  /** The last instant a fresh read would still serve this quote. An upper bound: a newer quote can replace it sooner. */
  validUntil?: IsoDateString;
}

/** Execution-adjusted NBBO block: fee-aware best bid/ask re-ranked by executability. */
export interface ExecutionAdjustedNbbo {
  bestAsk: ExecutionAdjustedBestPrice | null;
  bestBid: ExecutionAdjustedBestPrice | null;
  spreadBps: number | null;
  locked: boolean;
  crossed: boolean;
  executableConfidence: number;
  reasons: string[];
  feeModelVersion: string;
  calculatedAt: IsoDateString;
}

/** Why the Rust Item Store price does or does not cap the market. */
export type NbboStoreReason =
  | "in_store_marketable"
  | "left_store"
  | "account_bound"
  | "availability_unknown";

/** The Rust Item Store's fixed price beside the market. */
export interface NbboStore {
  /** Buyer-paid store price. Null for an account-bound item, which never trades. */
  priceUsdCents: Cents | null;
  /** Whether the store sells it now, from an observation at most two hours old. Null when unknown. */
  inStoreNow: boolean | null;
  /** Whether the store price caps the market. True only while the item is on sale. */
  isCeiling: boolean;
  /** Best ask against the store price, buyer-paid on both sides. Negative when the market is cheaper. Null when the item is not in the store now or either price is missing. */
  marketVsStoreBps: number | null;
  reason: NbboStoreReason;
}

/** `GET /v1/nbbo` (camelCase). */
export interface NbboResponse {
  marketHashName: string;
  canonicalItemId: string;
  bestAsk: NbboBestPrice | null;
  bestBid: NbboBestPrice | null;
  spreadBps: number | null;
  /** Rust only: absent for CS2, null for an item the store has never offered. */
  store?: NbboStore | null;
  marketCount: number;
  freshMarketCount: number;
  locked: boolean;
  crossed: boolean;
  confidence: number;
  calculatedAt: IsoDateString;
  /** Execution-adjusted "real best market"; null when no quotes. */
  executionAdjusted: ExecutionAdjustedNbbo | null;
  /** Present only when `currency` is not USD. */
  fx?: PriceFx;
}

export interface NbboDepthParams extends NbboParams {
  /** Aggregated depth levels per side (1–50, default 10). */
  depth?: number;
}

export interface NbboDepthQuote {
  market: string;
  level: number;
  price: Cents;
  /** Source price in minor units of `originalCurrency`, before conversion. Null when the market reports USD without a native amount. */
  originalPriceCents?: number | null;
  originalCurrency?: string | null;
  quantity: number;
  ordersCount: number;
  updatedAt: IsoDateString;
  isStale: boolean;
  priceKind?: QuotePriceKind;
  /** True only for an ask level you can buy at now. Always false on a bid. */
  purchasable?: boolean;
  valueKind?: ValueKind;
}

export interface NbboDepthLevel {
  rank: number;
  price: Cents;
  quantity: number;
  ordersCount: number;
  marketCount: number;
  cumulativeQuantity: number;
  updatedAt: IsoDateString;
  isStale: boolean;
  quotes: NbboDepthQuote[];
}

/** `GET /v1/nbbo/depth` (camelCase). */
export interface NbboDepthResponse {
  marketHashName: string;
  canonicalItemId: string;
  depth: number;
  marketCount: number;
  asks: NbboDepthLevel[];
  bids: NbboDepthLevel[];
  spreadBps: number | null;
  locked: boolean;
  crossed: boolean;
  calculatedAt: IsoDateString;
}
