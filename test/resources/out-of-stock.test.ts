import { describe, expect, it } from "vitest";
import {
  SkinpricerClient,
  type CurrentPriceResponse,
  type LastKnown,
  type OutOfStockResponse,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

const lastKnown: LastKnown = {
  lastAsk: {
    market: "buff163",
    price: 360515,
    observedAt: "2026-12-15T09:40:00.000Z",
    resolution: "10m",
  },
  lastSale: {
    market: "skinport",
    price: 371552,
    window: "30d",
    saleCount: 2,
    saleCount90d: 5,
    snapshotAt: "2026-12-16T04:00:00.000Z",
  },
};

function setup(responses: MockResponseInit | MockResponseInit[]) {
  const mock = createMockFetch(responses);
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
    retry: false,
  });
  return { client, mock };
}

describe("pricing.get", () => {
  it("returns the last known ask and sale of an item with no live ask", async () => {
    const body: CurrentPriceResponse = {
      canonicalItemId: "cm1",
      name: "Sticker Slab | Titan | Katowice 2014",
      markets: [],
      bestAsk: null,
      bestBid: null,
      calculatedAt: "2026-12-16T10:00:00.000Z",
      lastKnown,
    };
    const { client } = setup({ json: body });
    const result = await client.pricing.get(body.name);
    expect(result.markets).toEqual([]);
    expect(result.lastKnown).toEqual(lastKnown);
  });
});

describe("prices.outOfStock", () => {
  it("lists the items with no live ask", async () => {
    const body: OutOfStockResponse = {
      game: "cs2",
      snapshotGeneratedAt: "2026-12-16T09:50:00.000Z",
      builtAt: "2026-12-16T09:52:10.000Z",
      total: 3115,
      offset: 200,
      limit: 100,
      items: [
        {
          canonicalItemId: "cm1",
          name: "Sticker Slab | Titan | Katowice 2014",
          bestBid: {
            market: "csfloat",
            price: 300000,
            updatedAt: "2026-12-16T09:49:00.000Z",
            isStale: false,
          },
          buyOrders: [
            {
              market: "csfloat",
              price: 300000,
              fetchedAt: "2026-12-16T09:49:00.000Z",
              isStale: false,
              quoteSize: 1,
              totalQuantity: 1,
            },
          ],
          lastKnown,
        },
        {
          canonicalItemId: "cm2",
          name: "Sticker | Reason Gaming | Katowice 2014",
          bestBid: null,
          buyOrders: [],
          lastKnown: { lastAsk: null, lastSale: lastKnown.lastSale },
        },
      ],
    };
    const { client, mock } = setup({ json: body });
    const result = await client.prices.outOfStock({
      game: "cs2",
      limit: 100,
      offset: 200,
    });
    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/prices/out-of-stock?game=cs2&limit=100&offset=200",
    );
    expect(result).toEqual(body);
  });

  it("leaves out the page it is not given", async () => {
    const { client, mock } = setup({
      json: {
        game: "rust",
        snapshotGeneratedAt: "2026-12-16T09:50:00.000Z",
        builtAt: "2026-12-16T09:52:10.000Z",
        total: 0,
        offset: 0,
        limit: 1000,
        items: [],
      },
    });
    await client.prices.outOfStock({ game: "rust" });
    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/prices/out-of-stock?game=rust",
    );
  });
});
