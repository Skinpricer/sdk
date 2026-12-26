import { describe, expect, expectTypeOf, it } from "vitest";
import {
  SkinpricerClient,
  type CopyCheckPopulationFields,
  type PopulationResponse,
} from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

const counts = { seen: 2085, seen30d: 1658, seen365d: 2085, listedNow: 9 };

const report: PopulationResponse = {
  item: "★ Karambit | Doppler",
  finish: "Karambit | Doppler",
  generatedAt: "2026-12-26T03:15:44.433Z",
  counting: "Copies seen with a paint seed and a float: a lower bound.",
  variants: [
    {
      marketHashName: "★ Karambit | Doppler (Factory New)",
      exterior: "FACTORY_NEW",
      statTrak: false,
      souvenir: false,
      copies: counts,
      firstSeenAt: "2026-08-04T07:15:22.000Z",
      venues: ["csfloat", "dmarket", "marketcsgo"],
      phases: [
        {
          phase: "Phase 2",
          seen: 272,
          seen30d: 201,
          seen365d: 272,
          listedNow: 0,
        },
        { phase: null, seen: 449, seen30d: 343, seen365d: 449, listedNow: 0 },
      ],
      patternClasses: [
        {
          phase: "Phase 2",
          patternClass: "Max Pink",
          seen: 3,
          seen30d: 2,
          seen365d: 3,
          listedNow: 0,
        },
      ],
      blueBands: null,
      floatBands: [
        {
          fromFloat: 0,
          toFloat: 0.01,
          seen: 306,
          seen30d: 247,
          seen365d: 306,
          listedNow: 0,
        },
      ],
    },
    {
      marketHashName: "★ StatTrak™ Karambit | Doppler (Minimal Wear)",
      exterior: "MINIMAL_WEAR",
      statTrak: true,
      souvenir: false,
      copies: { seen: 0, seen30d: 0, seen365d: 0, listedNow: 0 },
      firstSeenAt: null,
      venues: [],
      phases: [],
      patternClasses: [],
      blueBands: null,
      floatBands: [],
    },
  ],
};

describe("population", () => {
  it("reads the keyless v2 route on the pricing host", async () => {
    const mock = createMockFetch({ json: report });
    const client = new SkinpricerClient({
      apiKey: "sk_test_abc",
      fetch: mock.fetch,
      retry: false,
    });
    const res = await client.population.get("★ Karambit | Doppler");
    const url = new URL(mock.calls[0]?.url ?? "");
    expect(url.origin).toBe("https://pricing.skinpricer.com");
    expect(url.pathname).toBe("/v2/public/population");
    expect(url.searchParams.get("item")).toBe("★ Karambit | Doppler");
    expect(mock.calls[0]?.headers.authorization).toBeUndefined();
    expect(res).toEqual(report);
    expect(res.variants[0]?.phases?.[1]?.phase).toBeNull();
    expect(res.variants[1]?.firstSeenAt).toBeNull();
  });

  it("types copy-check revisions saved before population as valid", () => {
    const saved: CopyCheckPopulationFields = {};
    const current: CopyCheckPopulationFields = {
      population: null,
      populationReason: "population_unavailable",
    };
    expect(saved).not.toHaveProperty("population");
    expect(current.populationReason).toBe("population_unavailable");
    expectTypeOf(client().population.get).returns.toEqualTypeOf<
      Promise<PopulationResponse>
    >();
  });
});

function client() {
  return new SkinpricerClient({ apiKey: "sk_test_abc" });
}
