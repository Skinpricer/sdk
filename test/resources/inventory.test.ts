import { describe, expect, expectTypeOf, it } from "vitest";
import {
  SkinpricerClient,
  type BestMatchingBid,
  type BestMatchingBidReason,
  type CopyInput,
  type CopyPopulation,
  type CopyPopulationReason,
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
  bestMatchingBid: {
    market: "csfloat",
    priceCents: 1342,
    ageSeconds: 41,
    netCents: 1315,
    conditions: {
      phase: null,
      paintSeed: null,
      floatMin: null,
      floatMax: null,
    },
  },
  bestMatchingBidReason: null,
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

const doppler: ValuedCopy = {
  ...copy,
  canonicalItemId: "cmlog0b1c07ab01yo2xk4dq9e",
  marketHashName: "★ Karambit | Doppler (Factory New) - Phase 2",
  slug: "karambit-doppler-factory-new-phase-2",
  float: 0.0153,
  paintSeed: 412,
  bestMatchingBid: {
    market: "dmarket",
    priceCents: 152000,
    ageSeconds: 18,
    netCents: 147440,
    feeSource: "key_profile",
    conditions: {
      phase: "Phase 2",
      paintSeed: 412,
      floatMin: 0,
      floatMax: 0.02,
    },
  },
};

const body: CopyValuationResponse = {
  pricedAt: "2026-12-13T10:00:00.000Z",
  results: [
    { reference: "stock-1", copy, error: null },
    { reference: "stock-2", copy: doppler, error: null },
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
        float: 0.0153,
        paintSeed: 412,
        phase: "Phase 2",
        reference: "stock-2",
      },
      { item: "AK-47 | Redline (Field-Tested)", float: 0.5 },
    ];

    const result = await client.inventory.valueCopies(copies);

    expect(result).toEqual(body);
    expect(calls(mock)).toEqual({
      method: "POST",
      url: "https://pricing.skinpricer.com/v2/inventory/copies",
      body: { copies },
    });
    const [priced, phased, failed] = result.results;
    if (
      priced?.error !== null ||
      phased?.error !== null ||
      failed?.error === null
    ) {
      throw new Error("expected two priced copies, then an error");
    }
    expectTypeOf(priced.copy).toEqualTypeOf<ValuedCopy>();
    expect(priced.copy.bestMatchingBid?.conditions).toEqual({
      phase: null,
      paintSeed: null,
      floatMin: null,
      floatMax: null,
    });
    expect(phased.copy.bestMatchingBid?.conditions).toEqual({
      phase: "Phase 2",
      paintSeed: 412,
      floatMin: 0,
      floatMax: 0.02,
    });
    expectTypeOf(priced.copy.bestMatchingBid).toEqualTypeOf<
      BestMatchingBid | null | undefined
    >();
    expectTypeOf(priced.copy.bestMatchingBidReason).toEqualTypeOf<
      BestMatchingBidReason | null | undefined
    >();
    expectTypeOf(
      priced.copy.seedPremium!.source,
    ).toEqualTypeOf<SeedPremiumSource>();
    expectTypeOf(failed!.copy).toEqualTypeOf<null>();
  });

  it("reads the copy's population, or why it has none", async () => {
    const population: CopyPopulation = {
      group: "phase",
      groupName: "Phase 2",
      patternClass: "Max Pink",
      seenInGroup: 272,
      seenInItem: 2085,
      copySeen: true,
      floatRank: 14,
      floatRankOf: 272,
    };
    const reply: CopyValuationResponse = {
      pricedAt: body.pricedAt,
      results: [
        {
          reference: null,
          copy: { ...doppler, population, populationReason: null },
          error: null,
        },
        {
          reference: null,
          copy: { ...copy, population: null, populationReason: "not_counted" },
          error: null,
        },
      ],
    };
    const mock = createMockFetch({ json: reply });
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
    });

    const { results } = await client.inventory.valueCopies([
      { item: doppler.marketHashName, float: 0.0153, paintSeed: 412 },
      { item: copy.marketHashName },
    ]);

    expect(results[0]?.copy?.population).toEqual(population);
    expect(results[1]?.copy?.population).toBeNull();
    expect(results[1]?.copy?.populationReason).toBe("not_counted");
    expectTypeOf(results[0]!.copy!.population).toEqualTypeOf<
      CopyPopulation | null | undefined
    >();
    expectTypeOf(results[0]!.copy!.populationReason).toEqualTypeOf<
      CopyPopulationReason | null | undefined
    >();
  });

  it("keeps the pattern class on the seed premium only when supplied", async () => {
    const item = "★ Karambit | Case Hardened (Factory New)";
    const pooled: ValuedCopy = {
      ...copy,
      marketHashName: item,
      paintSeed: 4,
      seedPremium: { ...copy.seedPremium!, patternClass: "Blue Gem" },
    };
    const mock = createMockFetch({
      json: {
        pricedAt: body.pricedAt,
        results: [
          { reference: null, copy: pooled, error: null },
          { reference: null, copy, error: null },
        ],
      } satisfies CopyValuationResponse,
    });
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
    });
    const { results } = await client.inventory.valueCopies([
      { item, paintSeed: 4 },
      { item: copy.marketHashName, paintSeed: copy.paintSeed },
    ]);
    const premium = results[0]?.copy?.seedPremium;
    expectTypeOf(premium?.patternClass).toEqualTypeOf<string | undefined>();
    expect(premium?.patternClass).toBe("Blue Gem");
    expect(results[1]?.copy?.seedPremium).not.toHaveProperty("patternClass");
  });

  it("accepts a copy without a matching bid, or from a response that predates it", async () => {
    const {
      bestMatchingBid: _bid,
      bestMatchingBidReason: _reason,
      ...older
    } = copy;
    const unmatched: ValuedCopy = {
      ...copy,
      bestMatchingBid: null,
      bestMatchingBidReason: "no_fresh_bid",
    };
    const reply: CopyValuationResponse = {
      pricedAt: "2026-12-13T10:00:00.000Z",
      results: [
        { reference: null, copy: older, error: null },
        { reference: null, copy: unmatched, error: null },
      ],
    };
    const mock = createMockFetch({ json: reply });
    const client = new SkinpricerClient({
      apiKey: "test-key",
      fetch: mock.fetch,
    });

    const result = await client.inventory.valueCopies([
      { item: "AK-47 | Redline (Field-Tested)" },
      { item: "AK-47 | Redline (Field-Tested)", float: 0.1523 },
    ]);

    expect(result.results[0]?.copy).not.toHaveProperty("bestMatchingBid");
    expect(result.results[1]?.copy?.bestMatchingBidReason).toBe("no_fresh_bid");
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
