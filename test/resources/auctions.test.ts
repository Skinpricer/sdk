import { describe, expect, it } from "vitest";
import {
  SkinpricerClient,
  type AuctionResultsResponse,
  type AuctionsEndingResponse,
} from "../../src";
import { createMockFetch } from "../helpers/mock-fetch";

const item = "AK-47 | Case Hardened (Field-Tested)";

const ending: AuctionsEndingResponse = {
  feed: {
    polledAt: "2026-12-19T10:00:00.000Z",
    coveredUntil: null,
    feedExhausted: true,
  },
  matched: 2,
  auctions: [
    {
      listingId: "1053665721684462698",
      url: "https://csfloat.com/item/1053665721684462698",
      marketHashName: item,
      canonicalItemId: "cm0ak47chft",
      float: 0.2312,
      paintSeed: 661,
      phase: null,
      patternClass: "Blue Gem",
      floatRank: 40,
      floatRankOf: 900,
      stickers: [{ name: "Sticker | Crown (Foil)", slot: 0, wear: 0 }],
      stickerValue: {
        totalCents: 120000,
        scrapedTotalCents: 0,
        partial: false,
        craftTags: [],
        slots: [
          {
            slot: 0,
            name: "Sticker | Crown (Foil)",
            canonicalItemId: "cmlofb1w50dbg01yo0xwzsupf",
            wear: 0,
            scraped: false,
            status: "priced",
            price: 120000,
            market: "csfloat",
            quoteAgeSeconds: 300,
          },
        ],
      },
      charms: [{ name: "Charm | Die-cast AK", pattern: 12 }],
      currentBidCents: 450000,
      bidCount: 7,
      reservePriceCents: 300000,
      minNextBidCents: 455000,
      endsAt: "2026-12-19T12:00:00.000Z",
      seenAt: "2026-12-19T10:00:00.000Z",
      estimate: {
        estimatedAt: "2026-12-18T12:01:00.000Z",
        estimateCents: 900000,
        estimateReason: null,
        plainPriceCents: 6000,
        appliedPremium: "seed",
        floatPremium: null,
        floatPremiumReason: "no_fit",
        seedPremium: {
          premiumCents: 894000,
          multiplier: 150,
          comparableSaleCount: 12,
          patternClass: "Blue Gem",
        },
        seedPremiumReason: null,
      },
    },
  ],
};

const results: AuctionResultsResponse = {
  marketHashName: item,
  from: "2026-10-20T00:00:00.000Z",
  to: "2026-12-19T00:00:00.000Z",
  kinds: [
    {
      kind: "premium_pattern",
      sales: 3,
      compared: 2,
      medianRatio: 4.1,
      p90Ratio: 9.8,
      shareOver150Pct: 1,
    },
    {
      kind: "plain",
      sales: 40,
      compared: 0,
      medianRatio: null,
      p90Ratio: null,
      shareOver150Pct: null,
    },
  ],
  sales: [
    {
      listingId: "1050000000000000000",
      soldAt: "2026-12-18T21:14:00.000Z",
      priceCents: 25000,
      phase: null,
      float: 0.18,
      paintSeed: 151,
      stickerCount: 0,
      kinds: ["premium_pattern"],
      buyNowMedianCents: 6100,
      buyNowSaleCount: 64,
      ratio: 4.1,
    },
  ],
};

function setup(json: AuctionsEndingResponse | AuctionResultsResponse) {
  const mock = createMockFetch({ json });
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
  });
  return { client, calls: mock.calls };
}

describe("auctions", () => {
  it("reads ending auctions with every filter", async () => {
    const { client, calls } = setup(ending);
    const result = await client.auctions.ending({
      hours: 6,
      item,
      minPriceCents: 0,
      maxPriceCents: 1000000,
      phase: "Ruby",
      patternClass: "Blue Gem",
      maxFloatRank: 50,
      craftTag: "4x",
      limit: 20,
    });
    expect(result).toEqual(ending);
    expect(calls[0]?.method).toBe("GET");
    expect(calls[0]?.headers.authorization).toBe("Bearer test-key");
    const url = new URL(calls[0]!.url);
    expect(url.pathname).toBe("/v2/auctions/ending");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      hours: "6",
      item,
      minPriceCents: "0",
      maxPriceCents: "1000000",
      phase: "Ruby",
      patternClass: "Blue Gem",
      maxFloatRank: "50",
      craftTag: "4x",
      limit: "20",
    });
  });

  it("sends no query without filters", async () => {
    const { client, calls } = setup({ ...ending, matched: 0, auctions: [] });
    await client.auctions.ending();
    const url = new URL(calls[0]!.url);
    expect(url.pathname).toBe("/v2/auctions/ending");
    expect(url.search).toBe("");
  });

  it("reads one item's auction results", async () => {
    const { client, calls } = setup(results);
    expect(await client.auctions.results(item)).toEqual(results);
    expect(calls[0]?.headers.authorization).toBe("Bearer test-key");
    const url = new URL(calls[0]!.url);
    expect(url.pathname).toBe("/v2/auctions/results");
    expect(Object.fromEntries(url.searchParams)).toEqual({ item });
  });
});
