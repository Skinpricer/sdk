import { describe, expect, expectTypeOf, it } from "vitest";
import {
  SkinpricerClient,
  type FloatPremiumBandsResponse,
  type FloatPremiumEstimateResponse,
  type FloatPremiumMarket,
} from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

const marketHashName = "★ Karambit | Doppler (Factory New)";
const market = "dmarket_sell_listing";
const phase = "Phase 2";
const fittedAt = "2026-11-29T09:09:15.000Z";

function setup(json: FloatPremiumEstimateResponse | FloatPremiumBandsResponse) {
  const mock = createMockFetch({ json });
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
  });
  return { client, calls: mock.calls };
}

describe("floatPremium", () => {
  it("requests a float estimate for the selected phase and market", async () => {
    const params = { marketHashName, phase, float: 0.032, market } as const;
    const body: FloatPremiumEstimateResponse = {
      ...params,
      premium: {
        market,
        baseValueCents: 110000,
        attributePremiumCents: -5500,
        premiumMultiplier: 0.95,
        premiumRangeCents: { low: -6500, high: -4500 },
        premiumConfidence: "high",
        comparableSaleCount: 24,
        comparableWindowDays: 56,
        floatBand: { kind: "float_bin", fromFloat: 0.03, toFloat: 0.04 },
        components: [{ attribute: "float", premiumCents: -5500 }],
        modelVersion: "1",
        fittedAt,
      },
      reason: null,
    };
    const { client, calls } = setup(body);
    const result = await client.floatPremium.get(params);
    expectTypeOf(result).toEqualTypeOf<FloatPremiumEstimateResponse>();
    expectTypeOf<FloatPremiumMarket>().toEqualTypeOf<typeof market>();
    expect(result).toEqual(body);
    expect(calls[0]?.method).toBe("GET");
    expect(calls[0]?.headers.authorization).toBe("Bearer test-key");
    const url = new URL(calls[0]!.url);
    expect(url.pathname).toBe("/v1/float-premium");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      ...params,
      float: "0.032",
    });
  });

  it("sends float zero and returns the API's no-estimate reason", async () => {
    const body: FloatPremiumEstimateResponse = {
      marketHashName,
      phase: "",
      float: 0,
      market,
      premium: null,
      reason: "float_out_of_range",
    };
    const { client, calls } = setup(body);
    expect(await client.floatPremium.get({ marketHashName, float: 0 })).toEqual(
      body,
    );
    const url = new URL(calls[0]!.url);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      marketHashName,
      float: "0",
    });
  });

  it("requests the band table and preserves bands without estimates", async () => {
    const body: FloatPremiumBandsResponse = {
      marketHashName,
      phase,
      markets: [
        {
          market,
          baseValueCents: null,
          itemSaleCount: 12,
          comparableWindowDays: 56,
          modelVersion: "1",
          fittedAt,
          bands: [
            {
              kind: "percentile",
              fromFloat: 0.02,
              toFloat: 0.03,
              comparableSaleCount: 3,
              premiumMultiplier: null,
              premiumConfidence: null,
              reason: "too_few_comparables",
            },
          ],
        },
      ],
    };
    const { client, calls } = setup(body);
    const result = await client.floatPremium.bands({ marketHashName, phase });
    expectTypeOf(result).toEqualTypeOf<FloatPremiumBandsResponse>();
    expect(result).toEqual(body);
    expect(calls[0]?.method).toBe("GET");
    expect(calls[0]?.headers.authorization).toBe("Bearer test-key");
    const url = new URL(calls[0]!.url);
    expect(url.pathname).toBe("/v1/float-premium/bands");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      marketHashName,
      phase,
    });
  });
});
