import { expectTypeOf } from "vitest";
import type {
  AggregatePriceData,
  ArbitrageOpportunity,
  AttributeHistoryPoint,
  AttributePriceBucket,
  ArbitrageQuote,
  BestPrice,
  Buff163AttributePriceBucket,
  Buff163ItemSummary,
  BuyerCostStatus,
  KnownMarket,
  KNOWN_MARKETS,
  LatestBestPrice,
  LatestPricesResponse,
  NbboDepthResponse,
  PayWith,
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
  MarketWithoutData,
  MarketMinPrice,
  LatestPriceItem,
  LatestPricesLink,
  LatestPricesStreamMessage,
  ListingSticker,
  MarketAskPricePoint,
  MarketPricePoint,
  NbboBestPrice,
  NbboResponse,
  PriceHistoryPoint,
  PricingListingsResponse,
  RecommendationResponse,
  SchemaItem,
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
expectTypeOf<MarketFreshness["game"]>().toEqualTypeOf<"cs2" | "rust">();
expectTypeOf<FreshnessResponse["marketsWithoutData"]>().toEqualTypeOf<
  MarketWithoutData[]
>();
expectTypeOf<MarketWithoutData>().toEqualTypeOf<{
  market: string;
  game: "cs2" | "rust";
}>();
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
expectTypeOf<
  Pick<PriceHistoryPoint, "openPrice" | "openTime" | "closePrice" | "closeTime">
>().toEqualTypeOf<{
  openPrice?: number | null;
  openTime?: string | null;
  closePrice?: number | null;
  closeTime?: string | null;
}>();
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

expectTypeOf<BestPrice>().toEqualTypeOf<LatestBestPrice>();
expectTypeOf<"49skins">().toMatchTypeOf<(typeof KNOWN_MARKETS)[number]>();
expectTypeOf<"csmoney">().toMatchTypeOf<(typeof KNOWN_MARKETS)[number]>();
expectTypeOf<"steam-itemstore">().toMatchTypeOf<
  (typeof KNOWN_MARKETS)[number]
>();
expectTypeOf<MarketAskPricePoint["payWith"]>().toEqualTypeOf<
  PayWith | undefined
>();
expectTypeOf<MarketAskPricePoint["buyerCostStatus"]>().toEqualTypeOf<
  BuyerCostStatus | undefined
>();
expectTypeOf<MarketAskPricePoint["buyerCostCents"]>().toEqualTypeOf<
  number | null | undefined
>();

const currentPrice = {
  canonicalItemId: "cs2-ak-47-redline-ft",
  name: "AK-47 | Redline (Field-Tested)",
  markets: [
    {
      market: "csfloat",
      price: 1550,
      currency: "USD",
      originalPriceCents: null,
      originalCurrency: null,
      fetchedAt: "2026-11-26T07:00:05.000Z",
      validUntil: "2026-11-26T08:00:05.000Z",
      isStale: false,
      priceKind: "ask",
      purchasable: true,
      isLoneAsk: false,
      isUnbackedLoneAsk: false,
      buyerCostCents: 1550,
      buyerCostStatus: "complete",
      payWith: "cash",
    },
    {
      market: "swapgg",
      price: 1900,
      currency: "USD",
      fetchedAt: "2026-11-26T07:01:12.000Z",
      validUntil: "2026-11-26T08:01:12.000Z",
      isStale: false,
      priceKind: "ask",
      purchasable: true,
      buyerCostCents: null,
      buyerCostStatus: "unavailable",
      payWith: "site_credit",
      secondBestPrice: 1910,
      listingsWithin2Percent: 2,
    },
  ],
  buyOrders: [
    {
      market: "buff163",
      price: 1380,
      currency: "USD",
      originalPriceCents: 9940,
      originalCurrency: "CNY",
      fetchedAt: "2026-11-26T06:58:40.000Z",
      validUntil: "2026-11-26T07:58:40.000Z",
      priceKind: "bid",
      purchasable: false,
      valueKind: "cash",
    },
  ],
  bestAsk: {
    market: "csfloat",
    price: 1550,
    originalPriceCents: null,
    originalCurrency: null,
    updatedAt: "2026-11-26T07:00:05.000Z",
    isStale: false,
    priceKind: "ask",
    purchasable: true,
    validUntil: "2026-11-26T08:00:05.000Z",
    buyerCostCents: 1550,
    currency: "USD",
    buyerCostStatus: "complete",
    payWith: "cash",
  },
  bestBid: {
    market: "buff163",
    price: 1380,
    originalPriceCents: 9940,
    originalCurrency: "CNY",
    updatedAt: "2026-11-26T06:58:40.000Z",
    isStale: false,
    priceKind: "bid",
    purchasable: false,
    validUntil: "2026-11-26T07:58:40.000Z",
  },
  spreadBps: 1232,
  marketCount: 3,
  freshMarketCount: 3,
  buyerCostModelVersion: "cs2-ask-buyer-cost-v1",
  calculatedAt: "2026-11-26T07:02:00.000Z",
} satisfies CurrentPriceResponse;
expectTypeOf(currentPrice).toMatchTypeOf<CurrentPriceResponse>();

const latestPrices = {
  generatedAt: "2026-11-26T07:00:00.000Z",
  game: "cs2",
  currency: "USD",
  items: [
    {
      name: "AK-47 | Redline (Field-Tested)",
      canonicalItemId: "cs2-ak-47-redline-ft",
      bestAsk: {
        market: "youpin",
        price: 1520,
        originalPriceCents: 10950,
        originalCurrency: "CNY",
        updatedAt: "2026-11-26T06:59:31.000Z",
        isStale: false,
      },
      bestBid: null,
      markets: [
        {
          market: "youpin",
          price: 1520,
          fetchedAt: "2026-11-26T06:59:31.000Z",
          isStale: false,
          originalPriceCents: 10950,
          originalCurrency: "CNY",
          quoteSize: 41,
        },
      ],
      buyOrders: [],
    },
  ],
  itemCount: 1,
  buyerCostModelVersion: "cs2-ask-buyer-cost-v1",
  buyerTerms: {
    youpin: { buyerCostStatus: "partial", payWith: "cash" },
    swapgg: { buyerCostStatus: "unavailable", payWith: "site_credit" },
  },
} satisfies LatestPricesResponse;
expectTypeOf(latestPrices).toMatchTypeOf<LatestPricesResponse>();

const nbbo = {
  marketHashName: "Tempered AK47",
  canonicalItemId: "rust-tempered-ak47",
  bestAsk: {
    market: "rustskins",
    price: 203,
    originalPriceCents: null,
    originalCurrency: null,
    updatedAt: "2026-11-26T07:00:05.000Z",
    isStale: false,
    priceKind: "ask",
    purchasable: true,
    validUntil: "2026-11-26T08:00:05.000Z",
  },
  bestBid: null,
  spreadBps: null,
  store: {
    priceUsdCents: 249,
    inStoreNow: true,
    isCeiling: true,
    marketVsStoreBps: -1847,
    reason: "in_store_marketable",
  },
  marketCount: 2,
  freshMarketCount: 2,
  locked: false,
  crossed: false,
  confidence: 0.81,
  calculatedAt: "2026-11-26T07:02:00.000Z",
  executionAdjusted: {
    bestAsk: {
      market: "rustskins",
      price: 203,
      rawPrice: 203,
      originalPriceCents: null,
      originalCurrency: null,
      appliedFeeBps: null,
      feeStatus: "unknown",
      feeModelVersion: "exec-fees-v3-estimated",
      executability: 0.86,
      updatedAt: "2026-11-26T07:00:05.000Z",
      isStale: false,
      reasons: ["assumed_fees"],
      priceKind: "ask",
      purchasable: true,
      validUntil: "2026-11-26T08:00:05.000Z",
    },
    bestBid: null,
    spreadBps: null,
    locked: false,
    crossed: false,
    executableConfidence: 0.62,
    reasons: ["assumed_fees"],
    feeModelVersion: "exec-fees-v3-estimated",
    calculatedAt: "2026-11-26T07:02:00.000Z",
  },
} satisfies NbboResponse;
expectTypeOf(nbbo).toMatchTypeOf<NbboResponse>();

const nbboDepth = {
  marketHashName: "AK-47 | Redline (Field-Tested)",
  canonicalItemId: "cs2-ak-47-redline-ft",
  depth: 1,
  marketCount: 1,
  asks: [
    {
      rank: 1,
      price: 1520,
      quantity: 41,
      ordersCount: 41,
      marketCount: 1,
      cumulativeQuantity: 41,
      updatedAt: "2026-11-26T06:59:31.000Z",
      isStale: false,
      quotes: [
        {
          market: "youpin",
          level: 1,
          price: 1520,
          originalPriceCents: 10950,
          originalCurrency: "CNY",
          quantity: 41,
          ordersCount: 41,
          updatedAt: "2026-11-26T06:59:31.000Z",
          isStale: false,
          priceKind: "ask",
          purchasable: true,
        },
      ],
    },
  ],
  bids: [],
  spreadBps: null,
  locked: false,
  crossed: false,
  calculatedAt: "2026-11-26T07:02:00.000Z",
} satisfies NbboDepthResponse;
expectTypeOf(nbboDepth).toMatchTypeOf<NbboDepthResponse>();
const listings: PricingListingsResponse = {
  marketHashName: "AK-47 | Redline (Field-Tested)",
  canonicalItemId: "cm0000001",
  totalListings: 214,
  sampledListings: 2,
  floatCoverage: {
    coverage: "partial",
    sampledListings: 2,
    listingsWithFloat: 1,
    marketsWithFloat: ["csfloat"],
    marketsWithoutFloat: ["buff163"],
  },
  floatSummary: {
    observed: 0.2412,
    itemMin: 0.1,
    itemMax: 0.7,
    observedSource: {
      market: "csfloat",
      price: 3120,
      fetchedAt: "2026-11-30T10:02:11.000Z",
      isStale: false,
    },
  },
  listings: [
    {
      listingId: "812345678901",
      market: "csfloat",
      price: 3120,
      currency: "USD",
      originalPriceCents: null,
      originalCurrency: null,
      floatValue: 0.2412,
      paintSeed: 661,
      paintIndex: 282,
      inspectLink: null,
      listingUrl: "https://csfloat.com/item/812345678901",
      stickers: [
        { name: "Sticker | Crown (Foil)", slot: 0, wear: 0 },
        { name: "Sticker | Crown (Foil)", slot: 1 },
      ],
      charms: [{ name: "Charm | Lil' Whiskers", slot: 0, pattern: 1203 }],
      stickerValue: {
        totalCents: 82400,
        scrapedTotalCents: 0,
        partial: false,
        craftTags: ["foil"],
        slots: [
          {
            slot: 0,
            name: "Sticker | Crown (Foil)",
            canonicalItemId: "cm0000002",
            wear: 0,
            scraped: false,
            status: "priced",
            price: 41200,
            market: "csfloat",
            quoteAgeSeconds: 95,
          },
          {
            slot: 1,
            name: "Sticker | Crown (Foil)",
            canonicalItemId: "cm0000002",
            wear: null,
            scraped: false,
            status: "priced",
            price: 41200,
            market: "csfloat",
            quoteAgeSeconds: 95,
          },
        ],
      },
      isStatTrak: false,
      fetchedAt: "2026-11-30T10:02:11.000Z",
      isStale: false,
      priceKind: "listing",
      purchasable: true,
    },
    {
      listingId: null,
      market: "buff163",
      price: 2985,
      currency: "USD",
      originalPriceCents: 21500,
      originalCurrency: "CNY",
      floatValue: null,
      paintSeed: null,
      paintIndex: null,
      inspectLink: null,
      listingUrl: null,
      stickers: [],
      charms: [],
      stickerValue: null,
      isStatTrak: false,
      fetchedAt: "2026-11-30T09:58:40.000Z",
      isStale: false,
      priceKind: "ask",
      purchasable: true,
    },
  ],
  tierListings: [],
  calculatedAt: "2026-11-30T10:03:00.000Z",
};
expectTypeOf(listings.listings[0]!.stickers).toEqualTypeOf<ListingSticker[]>();
expectTypeOf<ListingSticker["wear"]>().toEqualTypeOf<
  number | null | undefined
>();
expectTypeOf(listings.tierListings[0]!.tierLevel).toEqualTypeOf<number>();

const liquidity: Pick<
  LiquidityResponse,
  | "medianTimeToSellHours"
  | "p90TimeToSellHours"
  | "medianTimeToSellMinutes"
  | "p90TimeToSellMinutes"
  | "metrics"
  | "salesEvidence"
> = {
  medianTimeToSellHours: 0,
  p90TimeToSellHours: 1.38,
  medianTimeToSellMinutes: 26,
  p90TimeToSellMinutes: 83,
  metrics: [
    {
      market: "buff163",
      salesPerDay: 41.2,
      activeListings: 318,
      bestAskUsdCents: 63,
      originalPriceCents: 450,
      originalCurrency: "CNY",
      referenceAskUsdCents: 62,
      medianTimeToSellHours: 617.6,
      p90TimeToSellHours: 621.9,
      medianTimeToSellMinutes: 37056,
      p90TimeToSellMinutes: 37314,
      salesDataAgeMinutes: 12,
      listingsDataAgeMinutes: 4,
    },
  ],
  salesEvidence: {
    version: "sale_evidence_v1",
    cash: [
      {
        market: "csfloat",
        status: "partial",
        lane: "csfloat_sales",
        kind: "sale",
        observedCount: 7,
        observedUnit: "sales",
        observedBasis: "lower_bound",
        salesPer24h: null,
        windowFrom: "2026-11-29T10:00:00.000Z",
        windowTo: "2026-11-30T10:00:00.000Z",
        receivedAt: "2026-11-30T09:55:00.000Z",
        limitations: ["coverage_not_exhaustive"],
      },
    ],
    steamWallet: [],
  },
};
expectTypeOf(liquidity.salesEvidence).toEqualTypeOf<
  LiquidityResponse["salesEvidence"]
>();

expectTypeOf<
  Buff163AttributePriceBucket["avgAskOriginalPriceCents"]
>().toEqualTypeOf<number | null>();
expectTypeOf<AttributePriceBucket>().not.toHaveProperty(
  "avgAskOriginalPriceCents",
);
expectTypeOf<Buff163ItemSummary>().not.toHaveProperty(
  "avgAskOriginalPriceCents",
);
expectTypeOf<AttributeHistoryPoint>().not.toHaveProperty(
  "avgAskOriginalPriceCents",
);

const bucket: Pick<AttributePriceBucket, "sourceUpdatedAt" | "isStale"> = {
  sourceUpdatedAt: "2026-11-30T09:40:00.000Z",
  isStale: false,
};
expectTypeOf(bucket.isStale).toEqualTypeOf<boolean>();
expectTypeOf<AttributeHistoryPoint["avgAskBasis"]>().toEqualTypeOf<
  "listing_mean" | "lowest_ask" | "mixed" | null
>();

const schemaItem: SchemaItem = {
  id: "cm0000003",
  marketHashName: "★ Karambit | Doppler (Factory New)",
  slug: "karambit-doppler-factory-new",
  category: "knife",
  paintIndex: "418",
  paintIndexes: ["418", "1482"],
  image: "https://images.example.com/cm0000003.png",
  imageSizes: {
    "128": "https://images.example.com/cm0000003-128.webp",
    "256": "https://images.example.com/cm0000003-256.webp",
    "512": "https://images.example.com/cm0000003-512.webp",
  },
  ids: { csfloat: "karambit-doppler-factory-new" },
};
expectTypeOf(schemaItem.paintIndexes).toEqualTypeOf<string[] | undefined>();

const streamMessages: LatestPricesStreamMessage[] = [
  {
    type: "hello",
    game: "cs2",
    since: "6a8dd6cd12708edcc315476ecd91da07",
    head: "b08ed69c050a6735cb597a11c1d98077",
    retentionSeconds: 3600,
    filter: {
      markets: ["buff163", "csfloat"],
      items: 15,
      sides: null,
      best: false,
    },
  },
  { type: "reset", game: "cs2", reason: "cursor_unknown" },
];
for (const message of streamMessages) {
  if (message.type === "link")
    expectTypeOf(message).toEqualTypeOf<LatestPricesLink>();
  else if (message.type === "reset") expectTypeOf(message.reason).toBeString();
  else expectTypeOf(message.filter.items).toEqualTypeOf<number | null>();
}
