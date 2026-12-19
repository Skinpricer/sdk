import { describe, expect, it } from "vitest";
import {
  SkinpricerClient,
  type UnboxingRarePull,
  type UnboxingRarePullRanking,
  type UnboxingSummary,
  type UnboxingTopRarePull,
  type UnboxingValuation,
} from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

const statistics = {
  expectedProceedsCents: 60,
  expectedProfitCents: -195,
  edgeBps: -7663,
  profitProbability: 0.02,
  rareSpecialProbability: 0.0026,
  payoffMedianCents: -250,
  payoffP05Cents: -253,
  payoffP95Cents: -180,
  valueAtRisk5Cents: 253,
  varianceCentsSquared: 120000,
};

const rarePull: UnboxingRarePull = {
  kind: "doppler_phase",
  familyName: "★ Kukri Knife | Doppler",
  label: "Ruby",
  phase: "Ruby",
  seedCount: null,
  floatRange: null,
  probability: 0.0000128,
  oneInOpens: 78125,
  plainValueCents: 41000,
  valueCents: 152000,
  premiumMultiplier: null,
  premiumSource: "phase_cash_bid",
  premiumSourceDetail: null,
  sampleSize: null,
  status: "counted",
  reason: null,
  unpricedProbability: 0,
  evContributionCents: 1.42,
};

const valuation: UnboxingValuation = {
  containerId: "cmobi9zfa000p40a6gg8albgu",
  slug: "kilowatt-case",
  name: "Kilowatt Case",
  game: "cs2",
  status: "available",
  unavailableReason: null,
  caseQuote: {
    market: "marketcsgo",
    priceCents: 6,
    priceKind: "ask",
    purchasable: true,
    updatedAt: "2026-12-19T09:38:47.000Z",
  },
  keyCostCents: 249,
  keyCostSource: "assumed_usd_key_price",
  openingCostCents: 255,
  navCents: -189,
  premiumBps: null,
  statistics,
  statisticsBasis: "fresh_cash_bids",
  catalogCoverageProbability: 1,
  pricedProbability: 1,
  unpricedProbability: 0,
  pricedContributionCents: 60,
  outcomes: [],
  caveats: ["uniform_float_wear", "assumed_key_price"],
  assumptions: [],
  oddsSource: "valve_published",
  modelVersion: "unboxing-v2-uniform-float-phase-proxy",
  feeModelVersion: "exec-fees-v3-estimated",
  calculatedAt: "2026-12-19T09:40:47.639Z",
  rarePullsModelVersion: "rare-pulls-v1",
  rarePulls: [rarePull],
  rarePullsExtraCents: 1,
  evWithRarePulls: 61,
};

const topRarePull: UnboxingTopRarePull = {
  kind: "doppler_phase",
  familyName: "★ Kukri Knife | Doppler",
  label: "Ruby",
  phase: "Ruby",
  probability: 0.0000128,
  oneInOpens: 78125,
  plainValueCents: 41000,
  valueCents: 152000,
};

const ranking: UnboxingRarePullRanking = {
  sort: "share",
  minValueCents: 100000,
  containers: [
    {
      rank: 1,
      containerId: "cmobi9zfa000p40a6gg8albgu",
      canonicalItemId: "cmlofclgl0o0201vsxbu3p0cu",
      slug: "kilowatt-case",
      chance: 0.0000128,
      oneInOpens: 78125,
      specialCount: 1,
      expectedProceedsCents: 60,
      rarePullsExtraCents: 1,
      evWithRarePulls: 61,
      shareBps: 164,
      topRarePull,
    },
  ],
  rarePullsModelVersion: "rare-pulls-v1",
  calculatedAt: "2026-12-19T09:40:47.639Z",
  asOf: "2026-12-19T09:40:45.008Z",
  ageSeconds: 34,
  maxAgeSeconds: 600,
};

const summary: UnboxingSummary = {
  containerId: "cmobi9zfa000p40a6gg8albgu",
  canonicalItemId: "cmlofclgl0o0201vsxbu3p0cu",
  slug: "kilowatt-case",
  game: "cs2",
  status: "available",
  unavailableReason: null,
  estimate: null,
  caveats: [],
  modelVersion: "unboxing-v2-uniform-float-phase-proxy",
  feeModelVersion: "exec-fees-v3-estimated",
  calculatedAt: "2026-12-19T09:40:47.639Z",
  asOf: "2026-12-19T09:40:45.008Z",
  ageSeconds: 34,
  maxAgeSeconds: 600,
  topRarePulls: [topRarePull],
};

function setup(json: unknown) {
  const mock = createMockFetch({ json });
  const client = new SkinpricerClient({
    apiKey: "sk_test_abc",
    fetch: mock.fetch,
    retry: false,
  });
  const url = () => new URL(mock.calls[0]?.url ?? "");
  return { client, mock, url };
}

describe("unboxing", () => {
  it("reads a container valuation with its rare pulls", async () => {
    const { client, mock, url } = setup(valuation);
    const res = await client.unboxing.valuation("kilowatt-case", {
      keyCostCents: 0,
    });
    expect(url().origin).toBe("https://pricing.skinpricer.com");
    expect(url().pathname).toBe("/v1/containers/kilowatt-case/unboxing-ev");
    expect(url().searchParams.get("keyCostCents")).toBe("0");
    expect(mock.calls[0]?.headers.authorization).toBe("Bearer sk_test_abc");
    expect(res.rarePulls?.[0]?.oneInOpens).toBe(78125);
    expect(res.evWithRarePulls).toBe(61);
  });

  it("reads nav and encodes the container id", async () => {
    const { client, url } = setup(valuation);
    await client.unboxing.nav("a/b");
    expect(url().pathname).toBe("/v1/containers/a%2Fb/nav");
    expect(url().search).toBe("");
  });

  it("simulates with n and seed", async () => {
    const { client, url } = setup({ valuation, simulation: null });
    const res = await client.unboxing.simulate("kilowatt-case", {
      n: 500,
      seed: 7,
    });
    expect(url().pathname).toBe("/v1/containers/kilowatt-case/simulate");
    expect(url().searchParams.get("n")).toBe("500");
    expect(url().searchParams.get("seed")).toBe("7");
    expect(res.valuation.rarePullsExtraCents).toBe(1);
    expect(res.simulation).toBeNull();
  });

  it("reads the index", async () => {
    const { client, url } = setup({ constituents: [], exclusions: [] });
    await client.unboxing.index();
    expect(url().pathname).toBe("/v1/index/unboxing-ev");
  });

  it("ranks containers by rare pulls", async () => {
    const { client, url } = setup(ranking);
    const res = await client.unboxing.rarePulls({
      minValueCents: 100000,
      sort: "share",
    });
    expect(url().pathname).toBe("/v1/index/unboxing-rare-pulls");
    expect(url().searchParams.get("minValueCents")).toBe("100000");
    expect(url().searchParams.get("sort")).toBe("share");
    expect(res.containers[0]?.topRarePull?.label).toBe("Ruby");
  });

  it("reads the keyless summary with its top rare pulls", async () => {
    const { client, mock, url } = setup(summary);
    const res = await client.unboxing.summary("kilowatt-case");
    expect(url().origin).toBe("https://pricing.skinpricer.com");
    expect(url().pathname).toBe(
      "/v1/public/containers/kilowatt-case/unboxing-summary",
    );
    expect(mock.calls[0]?.headers.authorization).toBeUndefined();
    expect(res.topRarePulls).toHaveLength(1);
  });
});
