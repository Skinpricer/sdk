import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  CopyCheckSeedFields,
  SeedLookupResponse,
  SeedPremiumFinishResponse,
  SeedPremiumPooling,
  SeedPremiumSeedResponse,
  SeedPremiumUnit,
  UnderpricedPatternsResponse,
} from "../../src";
import { parseResponse } from "../../src/http/parse-response";

async function decode<T>(body: T): Promise<T> {
  const response = new Response(JSON.stringify(body));
  return (await parseResponse<T>(response)).data;
}

const fit = {
  finish: "Karambit | Marble Fade",
  phase: "",
  pooling: "pattern_class",
  source: "dmarket_csfloat_sell_listing",
  revision: "2026-12-16",
  fittedAt: "2026-12-16T09:31:15.000Z",
  windowFrom: "2025-12-16T09:31:15.000Z",
  methodVersion: 3,
} as const;

const estimate = {
  fadeRange: null,
  premium: true,
  premiumMultiplier: 1.5,
  range: { low: 1.3, high: 1.8 },
  copies: 20,
  sales: 24,
  newestSaleAt: "2026-12-15T10:00:00.000Z",
};

const priced: SeedPremiumUnit = {
  ...estimate,
  seed: null,
  patternClass: "Fire & Ice",
  memberSeeds: [5, 12],
  venues: {
    dmarket: { copies: 12, sales: 14 },
    csfloat: { copies: 9, sales: 10 },
  },
};

describe("CS2 seed premium responses", () => {
  it("keeps the class evidence when only one class passes its test", async () => {
    const unpriced: SeedPremiumUnit = {
      ...priced,
      patternClass: "Tricolor",
      memberSeeds: [1, 2],
      premium: false,
      premiumMultiplier: null,
      range: null,
    };
    const finish = await decode<SeedPremiumFinishResponse>({
      ...fit,
      status: "published",
      copies: 40,
      sales: 48,
      venues: {
        dmarket: { copies: 24, sales: 28 },
        csfloat: { copies: 18, sales: 20 },
      },
      newestSaleAt: estimate.newestSaleAt,
      heldOut: {
        cutoffAt: "2026-09-16T00:00:00.000Z",
        fitCopies: 30,
        testCopies: 10,
        premiumUnits: 1,
        testedPremiumUnits: 1,
        premiumTestCopies: 5,
        premiumTestMultiplier: 1.5,
        otherTestMultiplier: 1,
        lift: 1.5,
        pValue: 0.01,
        rankCorrelation: null,
        rankUnits: 2,
        passed: true,
      },
      seeds: [priced, unpriced],
    });
    expectTypeOf<SeedPremiumPooling>().toEqualTypeOf<
      "seed" | "fade_percentage" | "pattern_class"
    >();
    expect(finish.pooling).toBe("pattern_class");
    expect(finish.seeds).toStrictEqual([priced, unpriced]);

    const lookup = await decode<SeedPremiumSeedResponse>({
      ...fit,
      seed: 1,
      finishStatus: "published",
      status: "insufficient_sales",
      result: unpriced,
    });
    expect(lookup.result).toStrictEqual(unpriced);
    expect(lookup.result?.memberSeeds).toContain(lookup.seed);
    const missing = await decode<SeedPremiumSeedResponse>({
      ...lookup,
      seed: 0,
      result: null,
    });
    expect(missing.result).toBeNull();
  });

  it("reads individual seed and Fade rows without class fields", async () => {
    const header = {
      ...fit,
      methodVersion: 2,
      finishStatus: "published",
      status: "published",
    } as const;
    const seed = await decode<SeedPremiumSeedResponse>({
      ...header,
      finish: "AK-47 | Case Hardened",
      pooling: "seed",
      seed: 661,
      result: { ...estimate, seed: 661 },
    });
    const fade = await decode<SeedPremiumSeedResponse>({
      ...header,
      finish: "Karambit | Fade",
      pooling: "fade_percentage",
      seed: 4,
      result: { ...estimate, seed: null, fadeRange: { from: 93, to: 95 } },
    });
    expect(seed.result?.seed).toBe(661);
    expect(fade.result?.fadeRange).toEqual({ from: 93, to: 95 });
    for (const row of [seed.result, fade.result]) {
      expect(row).not.toHaveProperty("patternClass");
      expect(row).not.toHaveProperty("memberSeeds");
      expect(row).not.toHaveProperty("venues");
    }
  });

  it("names the class in cross-finish estimates and finder listings", async () => {
    const lookup = await decode<SeedLookupResponse>({
      seed: 5,
      revision: fit.revision,
      fittedAt: fit.fittedAt,
      publishedFinishes: 1,
      listingsCheckedAt: null,
      reason: null,
      premiums: [
        {
          ...estimate,
          finish: fit.finish,
          phase: "",
          pooling: "pattern_class",
          patternClass: "Fire & Ice",
          liveListings: null,
        },
      ],
      noPremium: [],
    });
    const finder = await decode<UnderpricedPatternsResponse>({
      builtAt: fit.fittedAt,
      listings: [
        {
          marketHashName: "★ Karambit | Marble Fade (Factory New)",
          market: "csfloat",
          listingId: null,
          listingUrl: null,
          priceCents: 104000,
          float: 0.02,
          paintSeed: 5,
          plainPriceCents: 100000,
          seedLowCents: 130000,
          seedHighCents: 180000,
          pooling: "pattern_class",
          patternClass: "Fire & Ice",
          copies: 20,
          sales: 24,
          gap: 0.2,
          lastSeenAt: fit.fittedAt,
        },
      ],
    });
    expect(lookup.premiums[0]?.patternClass).toBe("Fire & Ice");
    expect(finder.listings[0]?.patternClass).toBe("Fire & Ice");
  });

  it("accepts a saved copy check with or without a class", async () => {
    const premium = {
      attributePremiumCents: 50000,
      premiumMultiplier: 1.5,
      premiumRangeCents: { low: 30000, high: 80000 },
      comparableSaleCount: 24,
      venue: "dmarket_csfloat",
      windowDays: 365,
    } as const;
    const saved = await decode<CopyCheckSeedFields>({
      seedPremium: premium,
      seedPremiumReason: null,
    });
    const current = await decode<CopyCheckSeedFields>({
      seedPremium: { ...premium, patternClass: "Fire & Ice" },
      seedPremiumReason: null,
    });
    expect(saved.seedPremium).not.toHaveProperty("patternClass");
    expect(current.seedPremium?.patternClass).toBe("Fire & Ice");
  });
});
