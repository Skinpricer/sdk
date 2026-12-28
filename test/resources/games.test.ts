import { describe, expect, it } from "vitest";
import { ConfigurationError, SkinpricerClient } from "../../src";
import * as sdk from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

function setup() {
  const mock = createMockFetch({ json: {} });
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
    retry: false,
  });
  return { client, mock };
}

const selectors = {
  cs2: "AK-47 | Redline (Field-Tested)",
  rust: "Tempered AK47",
} as const;

describe.each(["cs2", "rust"] as const)("%s customer resources", (game) => {
  it("routes every supported paid operation with an explicit game", async () => {
    const { client, mock } = setup();
    const scoped = client.forGame(game);
    const name = selectors[game];
    const encoded = encodeURIComponent(name);
    await scoped.items.search({ search: name, page: 2, perPage: 20 });
    await scoped.pricing.get(name, { markets: ["skinport"] });
    await scoped.pricing.listings(name, { limit: 5 });
    await scoped.history.get(name, { interval: "HOUR_1" });
    await scoped.history.byMarket(name, {
      listingType: "SALE_HISTORY",
      salesWindow: "7d",
    });
    await scoped.nbbo.get({ marketHashName: name });
    await scoped.nbbo.depth({ marketHashName: name, depth: 3 });
    await scoped.liquidity.get(name, { market: "skinport", askPrice: 1200 });
    await scoped.liquidity.summary(name);
    await scoped.liquidity.batch({
      marketHashNames: [name],
      market: "skinport",
    });
    await scoped.schema.snapshot();
    await scoped.schema.get(name);
    await scoped.schema.changes({ since: 0, limit: 1 });
    expect(mock.calls.map((call) => new URL(call.url).pathname)).toEqual([
      "/v2/items",
      `/v2/pricing/${encoded}`,
      `/v2/pricing/${encoded}/listings`,
      `/v2/pricing/${encoded}/history`,
      `/v2/pricing/${encoded}/history/markets`,
      "/v2/nbbo",
      "/v2/nbbo/depth",
      `/v2/liquidity/${encoded}`,
      `/v2/liquidity/summary/${encoded}`,
      "/v2/liquidity/batch",
      "/v2/schema",
      `/v2/schema/items/${encoded}`,
      "/v2/schema/changes",
    ]);
    for (const call of mock.calls) {
      const url = new URL(call.url);
      expect(url.origin).toBe("https://pricing.skinpricer.com");
      expect(url.searchParams.get("game")).toBe(game);
      expect(call.headers.authorization).toBe("Bearer test-key");
    }
    expect(mock.calls[9]?.method).toBe("POST");
    expect(JSON.parse(mock.calls[9]!.body!)).toEqual({
      marketHashNames: [name],
      market: "skinport",
    });
    expect(new URL(mock.calls[0]!.url).searchParams.get("page")).toBe("2");
    expect(new URL(mock.calls[7]!.url).searchParams.get("askPrice")).toBe(
      "1200",
    );
  });

  it("exposes public market health without sending the API key", async () => {
    const { client, mock } = setup();
    await client.forGame(game).markets.health();
    expect(mock.calls[0]?.url).toBe(
      `https://api.skinpricer.com/v2/markets/health?game=${game}`,
    );
    expect(mock.calls[0]?.headers.authorization).toBeUndefined();
  });
});

describe("single history read", () => {
  it("sends basis and currency on a game-scoped read", async () => {
    const { client, mock } = setup();
    const history = client.forGame("cs2").history;
    await history.get(selectors.cs2, {
      listingType: "SALE_HISTORY",
      basis: "cash_venue_windows_v1",
      currency: "EUR",
    });
    await history.byMarket(selectors.cs2, { currency: "JPY" });
    const [single, byMarket] = mock.calls.map(
      (call) => new URL(call.url).searchParams,
    );
    expect(single?.get("basis")).toBe("cash_venue_windows_v1");
    expect(single?.get("currency")).toBe("EUR");
    expect(byMarket?.get("currency")).toBe("JPY");
    expect(byMarket?.has("basis")).toBe(false);
  });

  it("sends basis on the default client", async () => {
    const { client, mock } = setup();
    await client.history.get(selectors.cs2, {
      listingType: "SALE_HISTORY",
      basis: "cash_venue_windows_v1",
    });
    const url = new URL(mock.calls[0]!.url);
    expect(url.pathname).toContain("/v1/pricing/");
    expect(url.searchParams.get("basis")).toBe("cash_venue_windows_v1");
    expect(url.searchParams.has("currency")).toBe(false);
  });
});

describe("current price and NBBO currency", () => {
  it("sends currency on game-scoped reads", async () => {
    const { client, mock } = setup();
    const scoped = client.forGame("cs2");
    await scoped.pricing.get(selectors.cs2, {
      markets: ["skinport"],
      currency: "EUR",
    });
    await scoped.nbbo.get({ marketHashName: selectors.cs2, currency: "JPY" });
    await scoped.nbbo.depth({ marketHashName: selectors.cs2 });
    const [pricing, nbbo, depth] = mock.calls.map(
      (call) => new URL(call.url).searchParams,
    );
    expect(pricing?.get("currency")).toBe("EUR");
    expect(pricing?.get("markets")).toBe("skinport");
    expect(nbbo?.get("currency")).toBe("JPY");
    expect(depth?.has("currency")).toBe(false);
  });

  it("sends no currency on the default client", async () => {
    const { client, mock } = setup();
    await client.pricing.get(selectors.cs2);
    await client.nbbo.get({ marketHashName: selectors.cs2 });
    for (const call of mock.calls) {
      const url = new URL(call.url);
      expect(url.pathname.startsWith("/v1/")).toBe(true);
      expect(url.searchParams.has("currency")).toBe(false);
    }
  });
});

describe("history batch", () => {
  it("posts the items and history options with the game", async () => {
    const response = {
      listingType: "SELL_OFFER",
      priceKind: "ask_statistic",
      salesWindow: null,
      effectiveInterval: "1d",
      from: "2026-10-29T00:00:00.000Z",
      to: "2026-11-28T00:00:00.000Z",
      items: {
        "awp-asiimov-field-tested": {
          canonicalItemId: "awp-asiimov-ft",
          name: "AWP | Asiimov (Field-Tested)",
          history: [],
          listingType: "SELL_OFFER",
          priceKind: "ask_statistic",
          salesWindow: null,
          effectiveInterval: "1d",
        },
      },
      errors: {
        "No Such Item": {
          error: "not_found",
          status: 404,
          message: "Item not found",
        },
      },
      fx: {
        base: "USD",
        quote: "EUR",
        rate: 0.9127,
        source: "frankfurter",
        rateTime: "2026-11-27T15:18:43.322Z",
        minorUnitDigits: 2,
        rounding: "half_up",
        fxBasis: "current",
      },
    };
    const mock = createMockFetch({ json: response });
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
      retry: false,
    });
    const result = await client.forGame("cs2").history.batch({
      items: ["awp-asiimov-field-tested", "No Such Item"],
      from: new Date("2026-10-29T00:00:00Z"),
      to: "2026-11-28T00:00:00Z",
      interval: "DAY_1",
      currency: "EUR",
    });
    expect(result).toEqual(response);
    const call = mock.calls[0]!;
    expect(call.method).toBe("POST");
    expect(call.url).toBe(
      "https://pricing.skinpricer.com/v2/pricing/history/batch?game=cs2",
    );
    expect(JSON.parse(call.body!)).toEqual({
      items: ["awp-asiimov-field-tested", "No Such Item"],
      from: "2026-10-29T00:00:00.000Z",
      to: "2026-11-28T00:00:00Z",
      interval: "DAY_1",
      currency: "EUR",
    });
  });

  it("sends the sales options", async () => {
    const mock = createMockFetch({ json: {} });
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
      retry: false,
    });
    await client.forGame("rust").history.batch({
      items: ["Tempered AK47"],
      listingType: "SALE_HISTORY",
      salesWindow: "7d",
      basis: "cash_venue_windows_v1",
    });
    expect(mock.calls[0]!.url).toContain("game=rust");
    expect(JSON.parse(mock.calls[0]!.body!)).toEqual({
      items: ["Tempered AK47"],
      listingType: "SALE_HISTORY",
      salesWindow: "7d",
      basis: "cash_venue_windows_v1",
    });
  });
});

describe("game scope", () => {
  it("exports the documented pricing resource classes", () => {
    expect(
      Object.keys(sdk)
        .filter((name) => name.endsWith("Resource"))
        .sort(),
    ).toEqual([
      "AggregationsResource",
      "ArbitrageResource",
      "AttributePricesResource",
      "AuctionsResource",
      "BaseResource",
      "Buff163Resource",
      "CatalogResource",
      "ExecutionResource",
      "FloatPremiumResource",
      "HistoryResource",
      "InventoryResource",
      "ItemsResource",
      "LiquidityResource",
      "MarketAnalyticsResource",
      "MarketsResource",
      "NbboResource",
      "PopulationResource",
      "PricesResource",
      "PricingResource",
      "RecommendationsResource",
      "SalesResource",
      "SchemaResource",
      "ScreenerResource",
      "StatusResource",
      "SteamFxResource",
      "StickersResource",
      "UnboxingResource",
    ]);
  });

  it("does not change existing CS2 calls or another scoped client", async () => {
    const { client, mock } = setup();
    const rust = client.forGame("rust");
    await rust.pricing.get(selectors.rust);
    await client.pricing.get(selectors.cs2);
    await client.forGame("cs2").pricing.get(selectors.cs2);
    await rust.pricing.get(selectors.rust);
    expect(
      mock.calls.map((call) => new URL(call.url).searchParams.get("game")),
    ).toEqual(["rust", null, "cs2", "rust"]);
    expect(new URL(mock.calls[1]!.url).pathname).toContain("/v1/pricing/");
  });

  it("does not expose unavailable operations on game-scoped resources", () => {
    const { client } = setup();
    const rust = client.forGame("rust");
    expect(rust).not.toHaveProperty("aggregations");
    expect(rust).not.toHaveProperty("attributePrices");
    expect(rust).not.toHaveProperty("floatPremium");
    expect(rust).not.toHaveProperty("inventory");
    expect(rust.items).not.toHaveProperty("all");
    expect(rust.liquidity).not.toHaveProperty("bulk");
    expect(rust.liquidity).not.toHaveProperty("manifest");
    expect(client.history).not.toHaveProperty("batch");
  });

  it("rejects unsupported games before making a request", () => {
    const { client, mock } = setup();
    // @ts-expect-error Unsupported games are also rejected for JavaScript callers.
    expect(() => client.forGame("tf2")).toThrow(ConfigurationError);
    expect(mock.calls).toEqual([]);
  });

  it("preserves a custom gateway path when switching API versions", async () => {
    const { mock } = setup();
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
      baseUrl: "https://gateway.example.com/pricing/v1/",
      publicBaseUrl: "https://gateway.example.com/public/v1/",
    });
    await client.forGame("rust").items.search();
    await client.forGame("rust").markets.health();
    expect(mock.calls.map((call) => call.url)).toEqual([
      "https://gateway.example.com/pricing/v2/items?game=rust",
      "https://gateway.example.com/public/v2/markets/health?game=rust",
    ]);
  });

  it("keeps game and search filters on every pagination request", async () => {
    const mock = createMockFetch([
      {
        json: {
          data: [{ name: "Tempered AK47" }],
          pagination: { nextPage: 2 },
        },
      },
      {
        json: {
          data: [{ name: "Tempered Mask" }],
          pagination: { nextPage: null },
        },
      },
    ]);
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
    });
    const names = [];
    for await (const item of client
      .forGame("rust")
      .items.searchEach({ search: "Tempered" }))
      names.push(item.name);
    expect(names).toEqual(["Tempered AK47", "Tempered Mask"]);
    expect(
      mock.calls.map((call) => new URL(call.url).searchParams.get("page")),
    ).toEqual(["1", "2"]);
    expect(
      mock.calls.every(
        (call) =>
          call.url.includes("game=rust") &&
          call.url.includes("search=Tempered"),
      ),
    ).toBe(true);
  });
});
