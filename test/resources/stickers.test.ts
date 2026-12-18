import { describe, expect, it } from "vitest";
import { SkinpricerClient, type AppliedStickerResponse } from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

const counts = {
  copies: 531,
  last30Days: 499,
  listedNow: 162,
  byCount: [
    { count: 1, copies: 441 },
    { count: 2, copies: 21 },
    { count: 3, copies: 19 },
    { count: 4, copies: 49 },
    { count: 5, copies: 1 },
  ],
  topItems: [
    {
      marketHashName: "Glock-18 | Fade (Factory New)",
      copies: 26,
      listedNow: 22,
    },
  ],
  markets: ["csfloat", "dmarket", "steamcommunity"],
};

const applied: AppliedStickerResponse = {
  sticker: "Sticker | Crown (Foil)",
  canonicalItemId: "cmlofb1w50dbg01yo0xwzsupf",
  generatedAt: "2026-12-18T20:52:53.661Z",
  counting: "Copies seen with this sticker applied: a lower bound.",
  nonSouvenir: counts,
  souvenir: { ...counts, copies: 8, topItems: [], markets: ["csfloat"] },
  firstSeenWeekly: {
    start: "2026-11-27",
    listingsFrom: "2026-12-16",
    weeks: [
      {
        week: "2026-11-23",
        newCopies: 147,
        newSouvenirCopies: 7,
        backlog: true,
      },
      {
        week: "2026-11-30",
        newCopies: 89,
        newSouvenirCopies: 0,
        backlog: false,
      },
    ],
  },
  looseSupply: {
    asOf: "2026-12-18T12:00:00.000Z",
    listingCount: 158,
    markets: ["csfloat", "skinport"],
    changePercent30Days: -3.49,
  },
};

describe("applied stickers", () => {
  it("reads the keyless v2 route on the pricing host", async () => {
    const mock = createMockFetch({ json: applied });
    const client = new SkinpricerClient({
      apiKey: "sk_test_abc",
      fetch: mock.fetch,
      retry: false,
    });
    const res = await client.stickers.applied("Crown (Foil)");
    const url = new URL(mock.calls[0]?.url ?? "");
    expect(url.origin).toBe("https://pricing.skinpricer.com");
    expect(url.pathname).toBe("/v2/public/applied-stickers");
    expect(url.searchParams.get("sticker")).toBe("Crown (Foil)");
    expect(mock.calls[0]?.headers.authorization).toBeUndefined();
    expect(res.nonSouvenir.byCount).toHaveLength(5);
    expect(res.looseSupply?.listingCount).toBe(158);
  });

  it("sends the full market hash name and reads null loose supply", async () => {
    const mock = createMockFetch({
      json: { ...applied, looseSupply: null },
    });
    const client = new SkinpricerClient({
      apiKey: "sk_test_abc",
      fetch: mock.fetch,
      retry: false,
    });
    const res = await client.stickers.applied("Sticker | Crown (Foil)");
    expect(new URL(mock.calls[0]?.url ?? "").searchParams.get("sticker")).toBe(
      "Sticker | Crown (Foil)",
    );
    expect(res.looseSupply).toBeNull();
  });
});
