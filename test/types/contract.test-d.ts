import { expectTypeOf } from "vitest";
import type {
  AggregatePriceData,
  ArbitrageOpportunity,
  ArbitrageQuote,
  BestPrice,
  KnownMarket,
  BuyOrderEstimate,
  LiquidityBatchResponse,
  LiquidityBulkItem,
  LiquidityResponse,
  LiquiditySummaryResponse,
  CurrentPriceResponse,
  ExecutionAdjustedBestPrice,
  FreshnessResponse,
  ItemMinPrices,
  MarketAnalyticsPoint,
  MarketAnalyticsResponse,
  MarketLatency,
  MarketMaxOrder,
  MarketFreshness,
  MarketMinPrice,
  LatestPriceItem,
  MarketAskPricePoint,
  MarketPricePoint,
  NbboBestPrice,
  NbboResponse,
  PriceHistoryPoint,
  RecommendationResponse,
} from "../../src";

expectTypeOf<NbboBestPrice>().toHaveProperty("updatedAt");
expectTypeOf<NbboBestPrice>().toHaveProperty("isStale");

expectTypeOf<BestPrice>().not.toHaveProperty("updated_at");
expectTypeOf<BestPrice>().not.toHaveProperty("is_stale");
expectTypeOf<MarketMinPrice>().not.toHaveProperty("market_name");
expectTypeOf<ItemMinPrices>().not.toHaveProperty("market_hash_name");
expectTypeOf<MarketMaxOrder>().not.toHaveProperty("total_quantity");
expectTypeOf<MarketFreshness>().not.toHaveProperty("delay_seconds");
expectTypeOf<FreshnessResponse>().not.toHaveProperty("checked_at");
expectTypeOf<MarketLatency>().not.toHaveProperty("p95_latency_ms");
expectTypeOf<RecommendationResponse>().not.toHaveProperty("canonical_item_id");
expectTypeOf<MarketAnalyticsResponse>().not.toHaveProperty("calculated_at");
expectTypeOf<MarketAnalyticsPoint>().not.toHaveProperty("current_ask");
expectTypeOf<LiquidityBulkItem>().not.toHaveProperty("market_hash_name");

expectTypeOf<BestPrice["updatedAt"]>().toEqualTypeOf<string>();
expectTypeOf<BestPrice["isStale"]>().toEqualTypeOf<boolean>();
expectTypeOf<MarketMinPrice["marketName"]>().toEqualTypeOf<string>();
expectTypeOf<MarketMaxOrder["totalQuantity"]>().toEqualTypeOf<
  number | undefined
>();
expectTypeOf<ItemMinPrices["marketHashName"]>().toEqualTypeOf<string>();
expectTypeOf<MarketAnalyticsPoint["currentAsk"]>().toEqualTypeOf<
  number | null
>();
expectTypeOf<MarketAnalyticsResponse["windowHours"]>().toEqualTypeOf<number>();
expectTypeOf<
  RecommendationResponse["bestAsk"]
>().toEqualTypeOf<BestPrice | null>();
expectTypeOf<MarketFreshness["delaySeconds"]>().toEqualTypeOf<number>();
expectTypeOf<FreshnessResponse["overallStatus"]>().toEqualTypeOf<
  "healthy" | "degraded" | "stale"
>();
expectTypeOf<MarketLatency["p95LatencyMs"]>().toEqualTypeOf<number>();
expectTypeOf<LiquidityBulkItem["marketHashName"]>().toEqualTypeOf<string>();
expectTypeOf<LiquidityBulkItem["estimatedSaleTime"]>().toEqualTypeOf<string>();

expectTypeOf<ExecutionAdjustedBestPrice["appliedFeeBps"]>().toEqualTypeOf<
  number | null
>();
expectTypeOf<ExecutionAdjustedBestPrice["feeStatus"]>().toEqualTypeOf<
  "complete" | "partial" | "unknown" | undefined
>();
expectTypeOf<MarketPricePoint["valueKind"]>().toEqualTypeOf<
  "cash" | "wallet" | "bot_rate" | "unknown" | undefined
>();
expectTypeOf<MarketAnalyticsPoint["sellBasis"]>().toEqualTypeOf<
  "listing_statistic" | "lowest_ask" | undefined
>();

expectTypeOf<CurrentPriceResponse["calculatedAt"]>().toEqualTypeOf<string>();
expectTypeOf<PriceHistoryPoint["avgPrice"]>().toEqualTypeOf<number | null>();
expectTypeOf<MarketMinPrice["price"]>().toEqualTypeOf<number>();
expectTypeOf<ArbitrageOpportunity["maxTradableQuantity"]>().toEqualTypeOf<
  number | null
>();
expectTypeOf<ArbitrageOpportunity["estimatedNotionalCents"]>().toEqualTypeOf<
  number | null
>();
expectTypeOf<ArbitrageOpportunity["netSpreadBps"]>().toEqualTypeOf<number>();
expectTypeOf<ArbitrageOpportunity["sellerFeeBps"]>().toEqualTypeOf<number>();
expectTypeOf<ArbitrageOpportunity["feeModelVersion"]>().toEqualTypeOf<string>();
expectTypeOf<ArbitrageOpportunity["assumedFees"]>().toEqualTypeOf<
  boolean | undefined
>();
expectTypeOf<ArbitrageQuote["priceLevelQuantity"]>().toEqualTypeOf<
  number | null
>();

expectTypeOf<MarketPricePoint["quoteSize"]>().toEqualTypeOf<
  number | null | undefined
>();
expectTypeOf<MarketPricePoint["totalQuantity"]>().toEqualTypeOf<
  number | null | undefined
>();
expectTypeOf<MarketPricePoint["sourceUpdatedAt"]>().toEqualTypeOf<
  string | null | undefined
>();
expectTypeOf<MarketPricePoint["sourceTimeKind"]>().toEqualTypeOf<
  "payload" | "last_modified" | "cdn_age" | "none" | undefined
>();
expectTypeOf<MarketPricePoint["sourceAgeSeconds"]>().toEqualTypeOf<
  number | null | undefined
>();
expectTypeOf<MarketPricePoint>().not.toHaveProperty("isSourceStale");
expectTypeOf<MarketPricePoint["originalPriceCents"]>().toEqualTypeOf<
  number | null | undefined
>();
expectTypeOf<AggregatePriceData["basis"]>().toEqualTypeOf<
  "all_venues" | "corroborated_low_cluster" | undefined
>();

type Payout = "cash" | "wallet" | "bot_rate" | "unknown" | null | undefined;
expectTypeOf<
  LiquidityResponse["bestMarketToListPayout"]
>().toEqualTypeOf<Payout>();
expectTypeOf<
  LiquiditySummaryResponse["bestMarketToListPayout"]
>().toEqualTypeOf<Payout>();
expectTypeOf<
  LiquidityBulkItem["bestMarketToListPayout"]
>().toEqualTypeOf<Payout>();

expectTypeOf<"buff163">().toMatchTypeOf<KnownMarket>();
expectTypeOf<"a-brand-new-market">().toMatchTypeOf<KnownMarket>();

expectTypeOf<MarketPricePoint["priceSince"]>().toEqualTypeOf<
  string | undefined
>();
expectTypeOf<MarketPricePoint["previousPrice"]>().toEqualTypeOf<
  number | undefined
>();
expectTypeOf<MarketPricePoint["previousPriceSince"]>().toEqualTypeOf<
  string | undefined
>();
expectTypeOf<NbboBestPrice["priceSince"]>().toEqualTypeOf<string | undefined>();
expectTypeOf<NbboBestPrice["previousPrice"]>().toEqualTypeOf<
  number | undefined
>();
expectTypeOf<NbboResponse["bestAsk"]>().toEqualTypeOf<NbboBestPrice | null>();
expectTypeOf<CurrentPriceResponse["markets"]>().toEqualTypeOf<
  MarketAskPricePoint[]
>();
expectTypeOf<MarketAskPricePoint["secondBestPrice"]>().toEqualTypeOf<
  number | undefined
>();
expectTypeOf<MarketAskPricePoint["listingsWithin2Percent"]>().toEqualTypeOf<
  number | undefined
>();
expectTypeOf<
  NonNullable<CurrentPriceResponse["buyOrders"]>[number]
>().not.toHaveProperty("secondBestPrice");
expectTypeOf<NonNullable<LatestPriceItem["bestAsk"]>>().not.toHaveProperty(
  "priceSince",
);

expectTypeOf<LiquidityResponse["buyOrderEstimates"]>().toEqualTypeOf<
  BuyOrderEstimate[] | undefined
>();
expectTypeOf<
  LiquidityBatchResponse["results"][number]["buyOrderEstimates"]
>().toEqualTypeOf<BuyOrderEstimate[] | undefined>();
expectTypeOf<LiquiditySummaryResponse>().not.toHaveProperty(
  "buyOrderEstimates",
);
expectTypeOf<LiquidityBulkItem>().not.toHaveProperty("buyOrderEstimates");

const buyOrderEstimates: BuyOrderEstimate[] = [
  {
    market: "dmarket",
    available: true,
    kind: "estimate",
    model: "top-of-book-gamma-v1",
    calculatedAt: "2026-11-27T15:39:15.000Z",
    quoteAt: "2026-11-27T15:31:02.000Z",
    bestBidCents: 3511,
    bestAskCents: 4440,
    orderPriceCents: 3512,
    evidence: {
      basis: "labeled_buy_order_sales_at_or_below_price",
      windowHours: 168,
      salesAtOrBelowPriceCount: 11,
    },
    fillProbability: [
      { horizonHours: 1, probability: 0.04 },
      { horizonHours: 24, probability: 0.43 },
    ],
    confidence: "HIGH",
    calibration: {
      cohort: "10-49",
      horizonHours: 24,
      samples: 6670,
      predicted: 0.3879,
      observed: 0.4,
      error: -0.0121,
      baselinePredicted: 0.7013,
      tolerance: 0.08,
      passed: true,
      calibratedAt: "2026-11-27T15:39:15.000Z",
    },
  },
  { market: "steamcommunity", available: false, reason: "no_recent_history" },
  { market: "csfloat", available: false, reason: "unsupported_market" },
];
const [first] = buyOrderEstimates;
if (first?.available) {
  expectTypeOf(first.fillProbability).toEqualTypeOf<
    { horizonHours: 1 | 24; probability: number }[]
  >();
} else if (first) {
  expectTypeOf(first.reason).toBeString();
  expectTypeOf(first).not.toHaveProperty("fillProbability");
}
