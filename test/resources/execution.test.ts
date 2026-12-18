import { describe, expect, expectTypeOf, it } from "vitest";
import {
  SkinpricerClient,
  type ExecutionCheckResponse,
  type ExecutionFill,
  type ExecutionUnscoredReason,
} from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

const body: ExecutionCheckResponse = {
  game: "cs2",
  checkedAt: "2026-12-18T09:00:00.000Z",
  results: [
    {
      reference: "order-1",
      canonicalItemId: "cmlof9u7a06vi01yom3arewpl",
      marketHashName: "AK-47 | Redline (Field-Tested)",
      side: "buy",
      venue: "dmarket",
      quantity: 1,
      priceUsdCents: 1450,
      executedAt: "2026-12-16T14:03:12.000Z",
      bucket: "2026-12-16T14:00:00.000Z",
      bestAsk: { market: "csfloat", priceCents: 1398 },
      bestBid: { market: "csfloat", priceCents: 1350, netCents: 1310 },
      venueQuote: { askCents: 1420, bidCents: null },
      venuesInBucket: 9,
      saleMedian: { priceCents: 1405, saleCount: 14 },
      vsBestBps: 372,
      vsSaleMedianBps: 320,
      unscoredReason: null,
      message: null,
    },
    {
      reference: null,
      canonicalItemId: null,
      marketHashName: null,
      side: "sell",
      venue: "skinport",
      quantity: 2,
      priceUsdCents: 1410,
      executedAt: "2026-12-16T18:41:00.000Z",
      bucket: null,
      bestAsk: null,
      bestBid: null,
      venueQuote: null,
      venuesInBucket: 0,
      saleMedian: null,
      vsBestBps: null,
      vsSaleMedianBps: null,
      unscoredReason: "unknown_item",
      message: "No item has this name, slug or id.",
    },
  ],
  totals: [
    {
      venue: "dmarket",
      side: "buy",
      fills: 1,
      scoredFills: 1,
      quantity: 1,
      volumeUsdCents: 1450,
      medianVsBestBps: 372,
      p90VsBestBps: 372,
      overBestCents: 52,
    },
  ],
};

describe("execution", () => {
  it("posts the fills with the game and returns one result per fill", async () => {
    const mock = createMockFetch({ json: body });
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
    });
    const fills: ExecutionFill[] = [
      {
        item: "AK-47 | Redline (Field-Tested)",
        side: "buy",
        venue: "dmarket",
        priceUsdCents: 1450,
        executedAt: "2026-12-16T14:03:12Z",
        reference: "order-1",
      },
      {
        item: "no such item",
        side: "sell",
        venue: "skinport",
        price: { amount: "13.10", currency: "EUR" },
        quantity: 2,
        executedAt: "2026-12-16T18:41:00Z",
      },
    ];

    const result = await client.execution.check({ game: "cs2", fills });

    expect(result).toEqual(body);
    const call = mock.calls[0]!;
    expect(call.method).toBe("POST");
    expect(call.url).toBe(
      "https://pricing.skinpricer.com/v2/execution-check?game=cs2",
    );
    expect(JSON.parse(call.body!)).toEqual({ fills });
    expectTypeOf(
      result.results[0]!.unscoredReason,
    ).toEqualTypeOf<ExecutionUnscoredReason | null>();
  });
});
