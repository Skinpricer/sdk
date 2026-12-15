import { describe, expect, it } from "vitest";
import {
  SkinpricerClient,
  type CatalogItem,
  type PatternMeasurements,
  type PricingListingsResponse,
  type PricingTierListing,
  type SalesCoverageResponse,
} from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

function setup(json: unknown) {
  const mock = createMockFetch({ json });
  const client = new SkinpricerClient({
    apiKey: "sk_test_abc",
    fetch: mock.fetch,
    retry: false,
  });
  const url = (index = mock.calls.length - 1) =>
    new URL(mock.calls[index]?.url ?? "");
  return { client, mock, url };
}

const unmeasured = {
  patternClass: null,
  bluePct: null,
  goldPct: null,
  purplePct: null,
  backsideBluePct: null,
  backsideGoldPct: null,
  backsidePurplePct: null,
  redTipPct: null,
  blueTipPct: null,
  yellowTipPct: null,
  patternMethodVersion: null,
  patternGameBuild: null,
};

const measured: PatternMeasurements = {
  patternClass: "Blue Gem",
  bluePct: 96.49,
  goldPct: 1.65,
  purplePct: 0.52,
  backsideBluePct: 81.55,
  backsideGoldPct: 10.2,
  backsidePurplePct: 3.1,
  redTipPct: null,
  blueTipPct: null,
  yellowTipPct: null,
  patternMethodVersion: 1,
  patternGameBuild: "5999080774450858427",
};

const item: CatalogItem = {
  id: "cmlofc1pb0jz601vs61qawpye",
  slug: "ak-47-case-hardened-field-tested",
  name: "AK-47 | Case Hardened (Field-Tested)",
  exterior: "FIELD_TESTED",
  itemType: "SKIN",
  weaponId: "weapon_ak47",
  paintIndexes: ["44"],
  isStatTrak: false,
  isSouvenir: false,
  familySlug: "ak-47-case-hardened",
  popularityScore: 1,
  collections: [],
  updatedAt: "2026-12-15T00:00:00.000Z",
  paintSeed: 661,
  ...measured,
};

describe("catalog items", () => {
  it("sends the paint seed by slug to the keyless public host", async () => {
    const { client, mock, url } = setup({
      success: true,
      data: item,
      timestamp: "2026-12-15T00:00:00.000Z",
    });
    const res = await client.catalog.getBySlug(item.slug, {
      paintSeed: 661,
      lang: "de",
    });
    expect(url().origin).toBe("https://api.skinpricer.com");
    expect(url().pathname).toBe(`/v1/catalog/items/by-slug/${item.slug}`);
    expect(url().searchParams.get("paintSeed")).toBe("661");
    expect(url().searchParams.get("lang")).toBe("de");
    expect(mock.calls[0]?.headers.authorization).toBeUndefined();
    expect(res.data.patternClass).toBe("Blue Gem");
    expect(res.data.bluePct).toBe(96.49);
  });

  it.each([0, 1000])("sends seed %i by id", async (seed) => {
    const { client, url } = setup({ success: true, data: item });
    await client.catalog.get(item.id, { paintSeed: seed });
    expect(url().pathname).toBe(`/v1/catalog/items/${item.id}`);
    expect(url().searchParams.get("paintSeed")).toBe(String(seed));
  });

  it("omits the seed and reads null or absent measurements", async () => {
    const older: Partial<CatalogItem> = { ...item };
    for (const key of [...Object.keys(unmeasured), "paintSeed"]) {
      delete older[key as keyof CatalogItem];
    }
    const { client, url } = setup({ success: true, data: older });
    const res = await client.catalog.get(item.id);
    expect(url().search).toBe("");
    expect(res.data.patternClass).toBeUndefined();
    expect(res.data.paintSeed).toBeUndefined();

    const unknown = setup({
      success: true,
      data: { ...item, ...unmeasured, paintSeed: 7 },
    });
    const measured = await unknown.client.catalog.get(item.id, {
      paintSeed: 7,
    });
    expect(measured.data.patternClass).toBeNull();
    expect(measured.data.patternGameBuild).toBeNull();
  });
});

describe("listing pattern measurements", () => {
  const listing = {
    listingId: "1",
    market: "csfloat",
    price: 250000,
    currency: "USD" as const,
    originalPriceCents: null,
    originalCurrency: null,
    floatValue: 0.2,
    paintSeed: 661,
    paintIndex: 44,
    inspectLink: null,
    listingUrl: null,
    stickers: [],
    charms: [],
    stickerValue: null,
    isStatTrak: false,
    fetchedAt: "2026-12-15T00:00:00.000Z",
    isStale: false,
  };

  it("reads measured, unknown and older rows, tier listings included", async () => {
    const tier: PricingTierListing = {
      ...listing,
      ...unmeasured,
      paintSeed: 955,
      tierName: "Tier 1",
      tierLevel: 1,
      tierCanonicalItemId: "cm2",
      tierMarketHashName: "AK-47 | Case Hardened (Field-Tested) Tier 1",
      patternClass: "Blue",
      bluePct: 70.1,
    };
    const body: PricingListingsResponse = {
      marketHashName: item.name,
      canonicalItemId: item.id,
      totalListings: 3,
      sampledListings: 3,
      floatCoverage: {
        coverage: "complete",
        sampledListings: 3,
        listingsWithFloat: 3,
        marketsWithFloat: ["csfloat"],
        marketsWithoutFloat: [],
      },
      floatSummary: null,
      listings: [
        { ...listing, ...measured },
        { ...listing, ...unmeasured, paintSeed: null },
        listing,
      ],
      tierListings: [tier],
      calculatedAt: "2026-12-15T00:00:00.000Z",
    };
    const { client } = setup(body);
    const res = await client.pricing.listings(item.name);
    expect(res.listings[0]?.patternClass).toBe("Blue Gem");
    expect(res.listings[0]?.backsideBluePct).toBe(81.55);
    expect(res.listings[1]?.patternClass).toBeNull();
    expect(res.listings[2]?.patternClass).toBeUndefined();
    expect(res.tierListings[0]?.patternClass).toBe("Blue");
    expect(res.tierListings[0]?.redTipPct).toBeNull();
  });
});

describe("sales coverage", () => {
  const observed = {
    count: 4,
    unit: "sales" as const,
    basis: "lower_bound" as const,
    interval: null,
  };
  const body: SalesCoverageResponse = {
    success: true,
    data: {
      scope: {
        game: "cs2",
        canonicalItemId: item.id,
        markets: ["csfloat", "skinport"],
        from: "2026-12-08T00:00:00.000Z",
        to: "2026-12-15T00:00:00.000Z",
        receivedThrough: "2026-12-14T23:58:00.000Z",
      },
      coverage: [
        {
          market: "csfloat",
          availability: "observed",
          itemNames: [item.name],
          lanes: [],
          limitations: [],
          mergedSales: {
            lanes: ["sales"],
            strongestCoverage: "partial",
            completeness: "lower_bound",
            observed,
          },
          patternClasses: [
            { patternClass: "Blue Gem", count: 1 },
            { patternClass: "Gold", count: 2 },
            { patternClass: null, count: 1 },
          ],
        },
        {
          market: "skinport",
          availability: "unknown",
          itemNames: [],
          lanes: [],
          limitations: ["no_acquisition"],
        },
      ],
    },
    pagination: null,
  };

  it("routes the item and reads the pattern class counts", async () => {
    const { client, url } = setup(body);
    const res = await client.sales.coverage({
      slug: item.slug,
      markets: ["csfloat", "skinport"],
      from: "2026-12-08",
    });
    expect(url().origin).toBe("https://pricing.skinpricer.com");
    expect(url().pathname).toBe("/v2/sales/coverage");
    expect(url().searchParams.get("slug")).toBe(item.slug);
    expect(url().searchParams.get("markets")).toBe("csfloat,skinport");
    expect(url().searchParams.get("from")).toBe("2026-12-08");
    const [csfloat, skinport] = res.data.coverage;
    expect(csfloat?.patternClasses).toContainEqual({
      patternClass: null,
      count: 1,
    });
    expect(skinport?.patternClasses).toBeUndefined();
  });
});
