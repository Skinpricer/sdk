import { describe, expect, expectTypeOf, it } from "vitest";
import {
  ConfigurationError,
  SkinpricerClient,
  type ArbitrageOpportunitiesResponse,
  type ArbitrageOpportunity,
  type LiquidityBulkResponse,
  type LiquidityBulkVariant,
} from "../../src";
import { getMeta } from "../../src/meta";
import { createMockFetch } from "../helpers/mock-fetch";

const BASE = "https://pricing.skinpricer.com/v1";
const MHN = "AK-47 | Redline (Field-Tested)";
const ENCODED_MHN = encodeURIComponent(MHN);

function setup(json: unknown = {}) {
  const mock = createMockFetch({
    json,
    headers: { "x-ratelimit-remaining": "42" },
  });
  const client = new SkinpricerClient({
    apiKey: "sk_test_abc",
    fetch: mock.fetch,
    retry: false,
  });
  return { client, mock };
}

function lastUrl(mock: ReturnType<typeof setup>["mock"]): URL {
  const call = mock.calls[mock.calls.length - 1];
  if (!call) throw new Error("no request recorded");
  return new URL(call.url);
}

describe("resource routing — all 24 endpoints", () => {
  it("pricing.get", async () => {
    const { client, mock } = setup();
    await client.pricing.get(MHN, { markets: ["csfloat", "buff163"] });
    const url = lastUrl(mock);
    expect(mock.calls[0]?.method).toBe("GET");
    expect(url.pathname).toBe(`/v1/pricing/${ENCODED_MHN}`);
    expect(url.searchParams.get("markets")).toBe("csfloat,buff163");
  });

  it("pricing.listings", async () => {
    const { client, mock } = setup();
    await client.pricing.listings(MHN, { limit: 100 });
    const url = lastUrl(mock);
    expect(url.pathname).toBe(`/v1/pricing/${ENCODED_MHN}/listings`);
    expect(url.searchParams.get("limit")).toBe("100");
  });

  it("history.get", async () => {
    const { client, mock } = setup();
    await client.history.get(MHN, {
      interval: "HOUR_1",
      listingType: "SELL_OFFER",
    });
    const url = lastUrl(mock);
    expect(url.pathname).toBe(`/v1/pricing/${ENCODED_MHN}/history`);
    expect(url.searchParams.get("interval")).toBe("HOUR_1");
    expect(url.searchParams.get("listingType")).toBe("SELL_OFFER");
  });

  it("history.byMarket serializes Date range", async () => {
    const { client, mock } = setup();
    await client.history.byMarket(MHN, {
      from: new Date("2026-04-20T00:00:00.000Z"),
    });
    const url = lastUrl(mock);
    expect(url.pathname).toBe(`/v1/pricing/${ENCODED_MHN}/history/markets`);
    expect(url.searchParams.get("from")).toBe("2026-04-20T00:00:00.000Z");
  });

  it("nbbo.get sends marketHashName", async () => {
    const { client, mock } = setup();
    await client.nbbo.get({ marketHashName: MHN, markets: ["csfloat"] });
    const url = lastUrl(mock);
    expect(url.pathname).toBe("/v1/nbbo");
    expect(url.searchParams.get("marketHashName")).toBe(MHN);
    expect(url.searchParams.has("market_hash_name")).toBe(false);
    expect(url.searchParams.get("markets")).toBe("csfloat");
  });

  it("nbbo.depth", async () => {
    const { client, mock } = setup();
    await client.nbbo.depth({ marketHashName: MHN, depth: 25 });
    const url = lastUrl(mock);
    expect(url.pathname).toBe("/v1/nbbo/depth");
    expect(url.searchParams.get("marketHashName")).toBe(MHN);
    expect(url.searchParams.has("market_hash_name")).toBe(false);
    expect(url.searchParams.get("depth")).toBe("25");
  });

  it("aggregations.minPrices", async () => {
    const { client, mock } = setup({ items: [] });
    await client.aggregations.minPrices({ ids: ["a", "b"] });
    const url = lastUrl(mock);
    expect(url.pathname).toBe("/v1/aggregations/min-prices");
    expect(url.searchParams.get("ids")).toBe("a,b");
  });

  it("aggregations.maxOrders", async () => {
    const { client, mock } = setup({ items: [] });
    await client.aggregations.maxOrders({ ids: ["a"], markets: ["buff163"] });
    expect(lastUrl(mock).pathname).toBe("/v1/aggregations/max-orders");
  });

  it("items.search", async () => {
    const { client, mock } = setup({ data: [], pagination: {} });
    await client.items.search({ search: "Redline", page: 2, perPage: 50 });
    const url = lastUrl(mock);
    expect(url.pathname).toBe("/v1/items");
    expect(url.searchParams.get("search")).toBe("Redline");
    expect(url.searchParams.get("page")).toBe("2");
  });

  it("items.all returns an array with meta attached", async () => {
    const { client, mock } = setup([
      { id: "x", name: "X", latestPrices: [], priceAggregates: null },
    ]);
    const all = await client.items.all();
    expect(lastUrl(mock).pathname).toBe("/v1/items/all");
    expect(Array.isArray(all)).toBe(true);
    expect(getMeta(all)?.rateLimit.remaining).toBe(42);
  });

  it("status.freshness and status.marketLatency", async () => {
    const { client, mock } = setup({ markets: [] });
    await client.status.freshness();
    expect(lastUrl(mock).pathname).toBe("/v1/status/freshness");
    await client.status.marketLatency();
    expect(lastUrl(mock).pathname).toBe("/v1/status/market-latency");
  });

  it("arbitrage.opportunities", async () => {
    const { client, mock } = setup({ opportunities: [], totalCandidates: 0 });
    await client.arbitrage.opportunities({
      minSpreadBps: 300,
      minNotionalCents: 1500,
      sort: "spreadBps",
    });
    const url = lastUrl(mock);
    expect(url.pathname).toBe("/v1/arbitrage/opportunities");
    expect(url.searchParams.get("minSpreadBps")).toBe("300");
    expect(url.searchParams.get("minNotionalCents")).toBe("1500");
    expect(url.searchParams.get("sort")).toBe("spreadBps");
  });

  it.each(["minNotionalCents", "minNotional"] as const)(
    "arbitrage preserves explicit zero %s and unknown capacity",
    async (minimum) => {
      const calculatedAt = "2026-09-01T12:00:00.000Z";
      const response: ArbitrageOpportunitiesResponse = {
        opportunities: [
          {
            canonicalItemId: "item-1",
            marketHashName: MHN,
            slug: "ak-47-redline-field-tested",
            imageUrl: null,
            buy: {
              market: "buff163",
              price: 1000,
              quoteSize: 10,
              priceLevelQuantity: null,
              updatedAt: calculatedAt,
              isStale: false,
            },
            sell: {
              market: "dmarket",
              price: 1100,
              quoteSize: 20,
              priceLevelQuantity: null,
              updatedAt: calculatedAt,
              isStale: false,
            },
            spreadBps: 1000,
            spreadCents: 100,
            netSpreadBps: 450,
            estimatedNetCents: 45,
            sellerFeeBps: 500,
            feeModelVersion: "exec-fees-v1-estimated",
            maxTradableQuantity: null,
            estimatedNotionalCents: null,
            feeNotes: "Estimated fees apply.",
            freshness: { buyAgeMs: 0, sellAgeMs: 0 },
            calculatedAt,
          },
        ],
        totalCandidates: 1,
        calculatedAt,
      };
      const { client, mock } = setup(response);
      const result = await client.arbitrage.opportunities({ [minimum]: 0 });
      expect(lastUrl(mock).searchParams.get("minNotionalCents")).toBe("0");
      expect(lastUrl(mock).searchParams.has("minNotional")).toBe(false);
      expect(result.opportunities[0]?.maxTradableQuantity).toBeNull();
      expect(result.opportunities[0]?.estimatedNotionalCents).toBeNull();
      expect(result.opportunities[0]?.buy.priceLevelQuantity).toBeNull();
      expect(result.opportunities[0]?.sell.priceLevelQuantity).toBeNull();
      expect(result.opportunities[0]?.estimatedNetCents).toBe(45);
      expect(result.opportunities[0]?.netSpreadBps).toBe(450);
      expect(result.opportunities[0]?.sellerFeeBps).toBe(500);
      expect(result.opportunities[0]?.feeModelVersion).toBe(
        "exec-fees-v1-estimated",
      );
      expect(result.opportunities[0]?.assumedFees).toBeUndefined();
    },
  );

  it("arbitrage sorts by risk-adjusted spread and types the hold risk", async () => {
    const calculatedAt = "2026-12-17T14:00:00.000Z";
    const quote = {
      market: "buff163",
      price: 1000,
      quoteSize: 10,
      priceLevelQuantity: 2,
      updatedAt: calculatedAt,
      isStale: false,
    };
    const opportunity: ArbitrageOpportunity = {
      canonicalItemId: "item-1",
      marketHashName: MHN,
      slug: "ak-47-redline-field-tested",
      imageUrl: null,
      buy: quote,
      sell: { ...quote, market: "csfloat", price: 1100 },
      spreadBps: 1000,
      spreadCents: 100,
      netSpreadBps: 312,
      estimatedNetCents: 31,
      sellerFeeBps: 200,
      feeModelVersion: "exec-fees-v3-estimated",
      maxTradableQuantity: 2,
      estimatedNotionalCents: 2000,
      holdDays: 7,
      holdRiskBps: 640,
      holdRiskBasis: "steam_daily_sale_median",
      holdRiskReason: null,
      riskAdjustedNetSpreadBps: -328,
      feeNotes: "Estimated fees apply.",
      freshness: { buyAgeMs: 0, sellAgeMs: 0 },
      calculatedAt,
    };
    const response: ArbitrageOpportunitiesResponse = {
      opportunities: [
        opportunity,
        {
          ...opportunity,
          canonicalItemId: "item-2",
          holdRiskBps: null,
          holdRiskBasis: null,
          holdRiskReason: "no_card",
          riskAdjustedNetSpreadBps: null,
        },
      ],
      totalCandidates: 2,
      holdRiskModel: {
        method: "historical_var",
        confidence: 0.95,
        horizonDays: 7,
        description: "95% 7-day historical VaR from the item risk card.",
      },
      calculatedAt,
    };
    const { client, mock } = setup(response);
    const result = await client.arbitrage.opportunities({
      sort: "riskAdjusted",
      minRiskAdjustedSpreadBps: -500,
    });
    const url = lastUrl(mock);
    expect(url.searchParams.get("sort")).toBe("riskAdjusted");
    expect(url.searchParams.get("minRiskAdjustedSpreadBps")).toBe("-500");
    expect(result.holdRiskModel?.horizonDays).toBe(7);
    expect(result.opportunities[0]?.riskAdjustedNetSpreadBps).toBe(-328);
    expect(result.opportunities[1]?.holdRiskReason).toBe("no_card");
    expect(result.opportunities[1]?.riskAdjustedNetSpreadBps).toBeNull();
  });

  it("arbitrage prefers minNotionalCents over the deprecated minNotional", async () => {
    const { client, mock } = setup({ opportunities: [], totalCandidates: 0 });
    await client.arbitrage.opportunities({
      minNotionalCents: 2500,
      minNotional: 100,
    });
    expect(lastUrl(mock).searchParams.getAll("minNotionalCents")).toEqual([
      "2500",
    ]);
    expect(lastUrl(mock).searchParams.has("minNotional")).toBe(false);
  });

  it("arbitrage preserves the API default minimum when omitted", async () => {
    const { client, mock } = setup({ opportunities: [], totalCandidates: 0 });
    await client.arbitrage.opportunities();
    expect(lastUrl(mock).searchParams.has("minNotionalCents")).toBe(false);
    expect(lastUrl(mock).searchParams.has("minNotional")).toBe(false);
  });

  it("recommendations.get", async () => {
    const { client, mock } = setup();
    await client.recommendations.get(MHN);
    expect(lastUrl(mock).pathname).toBe(`/v1/recommendations/${ENCODED_MHN}`);
  });

  it("marketAnalytics.get", async () => {
    const { client, mock } = setup({ markets: [] });
    await client.marketAnalytics.get(MHN, { windowHours: 48 });
    const url = lastUrl(mock);
    expect(url.pathname).toBe(`/v1/market-analytics/${ENCODED_MHN}`);
    expect(url.searchParams.get("windowHours")).toBe("48");
  });

  it("attributePrices.latest and history", async () => {
    const { client, mock } = setup({ items: [] });
    await client.attributePrices.latest({
      attributes: ["float", "fade"],
      limit: 10,
    });
    const latest = lastUrl(mock);
    expect(latest.pathname).toBe("/v1/attribute-prices/latest");
    expect(latest.searchParams.get("attributes")).toBe("float,fade");

    await client.attributePrices.latest({
      marketHashName: "★ Karambit | Doppler (Factory New)",
      markets: ["dmarket"],
      attributes: ["phase", "seed", "float"],
    });
    expect(lastUrl(mock).searchParams.get("attributes")).toBe(
      "phase,seed,float",
    );

    await client.attributePrices.history({
      canonicalItemId: "clx",
      granularity: "1h",
      attributes: ["phase", "seed"],
    });
    expect(lastUrl(mock).pathname).toBe("/v1/attribute-prices/history");
    expect(lastUrl(mock).searchParams.get("attributes")).toBe("phase,seed");
  });

  it("buff163.latest and history", async () => {
    const { client, mock } = setup({ items: [] });
    await client.buff163.latest({ marketHashName: MHN });
    expect(lastUrl(mock).pathname).toBe("/v1/markets/buff163/latest");
    await client.buff163.history({ bucketIds: ["b1", "b2"] });
    const url = lastUrl(mock);
    expect(url.pathname).toBe("/v1/markets/buff163/history");
    expect(url.searchParams.get("bucketIds")).toBe("b1,b2");

    await client.buff163.latest({
      marketHashName: "★ Karambit | Doppler (Factory New) - Phase 2",
      attributes: ["phase", "float"],
    });
    expect(lastUrl(mock).searchParams.get("attributes")).toBe("phase,float");
  });

  it("uses the configured base url", async () => {
    const { mock } = setup();
    const client = new SkinpricerClient({
      apiKey: "sk_test_abc",
      fetch: mock.fetch,
      baseUrl: "https://pricing.example.com/v1",
      retry: false,
    });
    await client.status.freshness();
    expect(
      mock.calls[0]?.url.startsWith("https://pricing.example.com/v1/"),
    ).toBe(true);
    expect(BASE).toContain("skinpricer");
  });
});

describe("resource routing — liquidity, markets, aggregations by name", () => {
  it("aggregations.minPrices by marketHashNames", async () => {
    const { client, mock } = setup({ items: [] });
    await client.aggregations.minPrices({
      marketHashNames: [MHN, "AWP | Asiimov (Field-Tested)"],
    });
    const url = lastUrl(mock);
    expect(url.pathname).toBe("/v1/aggregations/min-prices");
    expect(url.searchParams.get("marketHashNames")).toBe(
      `${MHN},AWP | Asiimov (Field-Tested)`,
    );
    expect(url.searchParams.get("ids")).toBeNull();
  });

  it("aggregations.maxOrders by marketHashNames", async () => {
    const { client, mock } = setup({ items: [] });
    await client.aggregations.maxOrders({ marketHashNames: [MHN] });
    const url = lastUrl(mock);
    expect(url.pathname).toBe("/v1/aggregations/max-orders");
    expect(url.searchParams.get("marketHashNames")).toBe(MHN);
  });

  it("liquidity.get with askPrice + market", async () => {
    const { client, mock } = setup();
    await client.liquidity.get(MHN, { askPrice: 2500, market: "csfloat" });
    const url = lastUrl(mock);
    expect(url.pathname).toBe(`/v1/liquidity/${ENCODED_MHN}`);
    expect(url.searchParams.get("askPrice")).toBe("2500");
    expect(url.searchParams.get("market")).toBe("csfloat");
  });

  it("liquidity.summary", async () => {
    const { client, mock } = setup();
    await client.liquidity.summary(MHN);
    expect(lastUrl(mock).pathname).toBe(`/v1/liquidity/summary/${ENCODED_MHN}`);
  });

  it("liquidity.batch POSTs a marketHashNames body", async () => {
    const { client, mock } = setup({ results: [], notFound: [], requested: 0 });
    await client.liquidity.batch({
      marketHashNames: [MHN],
      market: "skinport",
    });
    const call = mock.calls[0];
    expect(call?.method).toBe("POST");
    expect(new URL(call!.url).pathname).toBe("/v1/liquidity/batch");
    expect(JSON.parse(call!.body ?? "{}")).toEqual({
      marketHashNames: [MHN],
      market: "skinport",
    });
  });

  it("liquidity.bulk and manifest", async () => {
    const { client, mock } = setup({ version: "1", items: {} });
    await client.liquidity.bulk();
    expect(lastUrl(mock).pathname).toBe("/v1/liquidity/items");
    await client.liquidity.manifest();
    expect(lastUrl(mock).pathname).toBe("/v1/liquidity/items/manifest");
  });

  it("liquidity.bulk returns variants by display name and full item key", async () => {
    const marketHashName = "★ Karambit | Doppler (Factory New)";
    const displayName = "Ruby";
    const name = `${marketHashName} - ${displayName}`;
    const liquidity = {
      liquidity: "very_liquid",
      estimatedSaleTime: "2 - 6 hours",
      liquidityBadge: "VERY_LIQUID",
      confidence: "HIGH",
      score: 74,
      bestMarketToList: "skinport",
      bestMarketToListPayout: "cash",
    } as const;
    const variant = { ...liquidity, marketHashName, name, displayName };
    const phaseItem = { ...liquidity, marketHashName: name, variants: {} };
    const { client } = setup({
      version: "1",
      calculatedAt: "2026-01-01T00:00:00.000Z",
      cadence: "PT10M",
      markets: ["skinport"],
      itemCount: 2,
      items: {
        [marketHashName]: {
          ...liquidity,
          marketHashName,
          variants: { [displayName]: variant },
        },
        [name]: phaseItem,
      },
    } satisfies LiquidityBulkResponse);

    const { items } = await client.liquidity.bulk();
    const nestedVariant = items[marketHashName]?.variants[displayName];
    expectTypeOf(nestedVariant).toEqualTypeOf<
      LiquidityBulkVariant | undefined
    >();
    expect(nestedVariant).toEqual(variant);
    expect(items[name]).toEqual(phaseItem);
  });

  it("liquidity.bulk and manifest return null for an unchanged ETag", async () => {
    const mock = createMockFetch({ status: 304, headers: { etag: '"7"' } });
    const client = new SkinpricerClient({
      apiKey: "sk_test_abc",
      fetch: mock.fetch,
      retry: false,
    });
    await expect(
      client.liquidity.bulk({ ifNoneMatch: '"7"' }),
    ).resolves.toBeNull();
    await expect(
      client.liquidity.manifest({ ifNoneMatch: '"7"' }),
    ).resolves.toBeNull();
    expect(mock.calls.map((call) => call.headers["if-none-match"])).toEqual([
      '"7"',
      '"7"',
    ]);
  });

  it("liquidity.get rejects the name reserved for the bulk map", async () => {
    const { client, mock } = setup();
    await expect(client.liquidity.get("items")).rejects.toBeInstanceOf(
      ConfigurationError,
    );
    expect(mock.calls).toHaveLength(0);
  });

  it('scoped liquidity.get keeps "items" as an item name', async () => {
    const { client, mock } = setup();
    await client.forGame("rust").liquidity.get("items");
    expect(lastUrl(mock).pathname).toBe("/v2/liquidity/items");
  });

  it('rejects empty, "." and ".." path segments before sending', async () => {
    const { client, mock } = setup();
    for (const name of ["", ".", ".."]) {
      await expect(client.pricing.get(name)).rejects.toBeInstanceOf(
        ConfigurationError,
      );
      await expect(client.schema.get(name)).rejects.toBeInstanceOf(
        ConfigurationError,
      );
    }
    await expect(
      client.forGame("rust").schema.get(".."),
    ).rejects.toBeInstanceOf(ConfigurationError);
    expect(mock.calls).toHaveLength(0);
  });

  it("allows dots inside a segment", async () => {
    const { client, mock } = setup();
    await client.pricing.get("...");
    expect(lastUrl(mock).pathname).toBe("/v1/pricing/...");
  });

  it("markets.health routes to the public api host", async () => {
    const { client, mock } = setup([]);
    const rows = await client.markets.health();
    const url = lastUrl(mock);
    expect(url.origin).toBe("https://api.skinpricer.com");
    expect(url.pathname).toBe("/v1/markets/health");
    expect(Array.isArray(rows)).toBe(true);
  });

  it("markets.health derives the public host from a custom pricing base", async () => {
    const { mock } = setup([]);
    const client = new SkinpricerClient({
      apiKey: "sk_test_abc",
      fetch: mock.fetch,
      baseUrl: "https://pricing.example.com/v1",
      retry: false,
    });
    await client.markets.health();
    const url = lastUrl(mock);
    expect(url.origin).toBe("https://api.example.com");
    expect(url.pathname).toBe("/v1/markets/health");
  });
});
