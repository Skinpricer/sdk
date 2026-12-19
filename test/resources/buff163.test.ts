import { describe, expect, expectTypeOf, it } from "vitest";
import {
  SkinpricerClient,
  type Buff163AttributeLatestResponse,
  type Buff163AttributePriceItem,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

const ITEM: Buff163AttributePriceItem = {
  canonicalItemId: "cmlofczf90qj401vsd80dskd1",
  marketHashName: "AK-47 | Case Hardened (Field-Tested)",
  market: "buff163",
  summary: {
    sourceItemId: "36534",
    askCents: 23230,
    askOriginalPriceCents: 155800,
    bidCents: 21470,
    bidOriginalPriceCents: 144000,
    originalCurrency: "CNY",
    askListingCount: 8568,
    bidOrderCount: 4,
    sourceUpdatedAt: "2026-12-19T12:00:00.000Z",
    isStale: false,
  },
  buckets: [
    {
      bucketId: "buff163:cmlofczf90qj401vsd80dskd1:float:0.07-0.08",
      bucketKey: "float:0.07-0.08",
      sourceBucketId: "buff163:cmlofczf90qj401vsd80dskd1:f0.07-0.08",
      bucketType: "attribute",
      attributeType: "float",
      attributeTypes: ["float"],
      sourceItemId: "36534",
      dimensions: {
        variant: null,
        float: {
          min: 0.07,
          max: 0.08,
          minInclusive: true,
          maxInclusive: false,
        },
        fade: null,
        pattern: null,
        finishCatalog: null,
        paintSeed: null,
        charmTemplate: null,
        stickerScrape: null,
        sourceTagId: null,
        sourceTagName: null,
        nameTag: null,
      },
      askCents: 22044,
      avgAskCents: 22978,
      medianAskCents: 22400,
      bidCents: 19706,
      askListingCount: 231,
      bidOrderCount: 12,
      askOriginalPriceCents: 147800,
      bidOriginalPriceCents: 132100,
      originalCurrency: "CNY",
      sourceUpdatedAt: "2026-12-19T11:50:00.000Z",
      collectedAt: "2026-12-19T11:59:53.000Z",
      isStale: false,
    },
  ],
};

const BODY: Buff163AttributeLatestResponse = {
  bucketSchemaVersion: 1,
  market: "buff163",
  currency: "USD",
  asOf: "2026-12-19T12:01:00.000Z",
  items: [ITEM],
  nextCursor: null,
  sourceGaps: [],
};

function setup(response: MockResponseInit = { json: BODY }) {
  const mock = createMockFetch(response);
  const client = new SkinpricerClient({
    apiKey: "sk_test_abc",
    fetch: mock.fetch,
    retry: false,
  });
  return { client, mock };
}

describe("buff163.latest", () => {
  it("returns the CNY prices, bid counts and item summary", async () => {
    const { client } = setup();
    const result = await client.buff163.latest({
      marketHashName: ITEM.marketHashName,
    });
    expect(result.items[0]?.summary?.askOriginalPriceCents).toBe(155800);
    expect(result.items[0]?.buckets[0]?.bidOrderCount).toBe(12);
    expect(result.items[0]?.buckets[0]?.originalCurrency).toBe("CNY");
  });

  it("yields typed items from latestEach", async () => {
    const { client } = setup();
    for await (const item of client.buff163.latestEach()) {
      expectTypeOf(item).toEqualTypeOf<Buff163AttributePriceItem>();
      expect(item.summary?.sourceItemId).toBe("36534");
    }
  });
});

describe("buff163.latestAll", () => {
  it("reads the whole snapshot without query parameters", async () => {
    const { client, mock } = setup();
    const result = await client.buff163.latestAll();
    expectTypeOf(result).toEqualTypeOf<Buff163AttributeLatestResponse>();
    const url = new URL(mock.calls[0]!.url);
    expect(url.pathname).toBe("/v1/markets/buff163/latest/all");
    expect(url.search).toBe("");
    expect(mock.calls[0]?.headers["if-none-match"]).toBeUndefined();
    expect(result.items).toHaveLength(1);
    expect(result.nextCursor).toBeNull();
  });

  it("returns null when the snapshot is unchanged", async () => {
    const { client, mock } = setup({ status: 304 });
    const result = await client.buff163.latestAll({
      ifNoneMatch: 'W/"b163-1"',
    });
    expectTypeOf(result).toEqualTypeOf<Buff163AttributeLatestResponse | null>();
    expect(result).toBeNull();
    expect(mock.calls[0]?.headers["if-none-match"]).toBe('W/"b163-1"');
  });
});
