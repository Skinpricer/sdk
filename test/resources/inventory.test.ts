import { describe, expect, expectTypeOf, it } from "vitest";
import {
  SkinpricerClient,
  type CopyInput,
  type CopyValuationResponse,
  type SeedPremiumSource,
  type ValuedCopy,
} from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

const copy: ValuedCopy = {
  canonicalItemId: "cmlof9u7a06vi01yom3arewpl",
  marketHashName: "AK-47 | Redline (Field-Tested)",
  slug: "ak-47-redline-field-tested",
  bestBid: { market: "csfloat", priceCents: 1342, ageSeconds: 41 },
  cashOut: {
    market: "csfloat",
    payout: "cash",
    bidCents: 1342,
    commissionBps: 200,
    withdrawalCents: 0,
    feeCents: 27,
    feeStatus: "complete",
    netCents: 1315,
    ageSeconds: 41,
  },
  bestAsk: { market: "csfloat", priceCents: 1410, ageSeconds: 12 },
  saleMedian7d: { priceCents: 1310, saleCount: 57 },
  plainPriceCents: 2850,
  float: 0.1523,
  paintSeed: 661,
  floatPremium: {
    attributePremiumCents: 1650,
    premiumMultiplier: 1.58,
    premiumRangeCents: { low: 1180, high: 2210 },
    comparableSaleCount: 24,
  },
  floatPremiumReason: null,
  seedPremium: {
    attributePremiumCents: 420,
    premiumMultiplier: 1.15,
    premiumRangeCents: { low: 180, high: 640 },
    comparableSaleCount: 9,
    source: "dmarket_csfloat_sell_listing",
  },
  seedPremiumReason: null,
};

const body: CopyValuationResponse = {
  pricedAt: "2026-12-13T10:00:00.000Z",
  results: [
    { reference: "stock-1", copy, error: null },
    {
      reference: null,
      copy: null,
      error: {
        code: "float_outside_wear",
        message: "Floats of this item run from 0.15 to below 0.38.",
      },
    },
  ],
};

describe("inventory", () => {
  it("posts the copies to the v2 route and returns one result per copy", async () => {
    const mock = createMockFetch({ json: body });
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
    });
    const copies: CopyInput[] = [
      {
        item: "AK-47 | Redline (Field-Tested)",
        float: 0.1523,
        paintSeed: 661,
        reference: "stock-1",
      },
      {
        item: "★ Karambit | Doppler (Factory New)",
        float: 0.5,
        phase: "Phase 2",
      },
    ];

    const result = await client.inventory.valueCopies(copies);

    expect(result).toEqual(body);
    expect(calls(mock)).toEqual({
      method: "POST",
      url: "https://pricing.skinpricer.com/v2/inventory/copies",
      body: { copies },
    });
    const [priced, failed] = result.results;
    if (priced?.error !== null || failed?.error === null) {
      throw new Error("expected a priced copy, then an error");
    }
    expectTypeOf(priced.copy).toEqualTypeOf<ValuedCopy>();
    expectTypeOf(
      priced.copy.seedPremium!.source,
    ).toEqualTypeOf<SeedPremiumSource>();
    expectTypeOf(failed!.copy).toEqualTypeOf<null>();
  });
});

function calls(mock: ReturnType<typeof createMockFetch>) {
  const call = mock.calls[0]!;
  return {
    method: call.method,
    url: call.url,
    body: call.body && JSON.parse(call.body),
  };
}
