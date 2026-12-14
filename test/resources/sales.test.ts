import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  getMeta,
  NotFoundError,
  ParseError,
  SkinpricerClient,
  type CraftSale,
  type CraftSalesResponse,
  type SalesDailyRow,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

const saleRow: SalesDailyRow = {
  date: "2026-11-26",
  game: "cs2",
  itemName: "AK-47 | Redline (Field-Tested)",
  phase: null,
  paintIndex: null,
  itemId: "cm1",
  market: "csfloat",
  lanes: ["sales"],
  evidence: "sales",
  side: "sell",
  statistic: null,
  resolutions: null,
  points: null,
  count: 3,
  countBasis: "sales",
  completeness: "lower_bound",
  economicBasis: "cash",
  currency: "USD",
  priceMin: "14.10",
  priceMax: "15.00",
  priceMedian: "14.50",
  priceMean: "14.53",
  usdCentsMin: 1410,
  usdCentsMax: 1500,
  usdCentsMedian: 1450,
  usdCentsMean: 1453,
  fxDate: "2026-11-26",
  firstAt: "2026-11-26T01:02:03.000Z",
  lastAt: "2026-11-26T22:10:00.000Z",
};

const pointRow: SalesDailyRow = {
  ...saleRow,
  market: "steamcommunity",
  lanes: ["history"],
  evidence: "points",
  side: null,
  statistic: "median",
  resolutions: ["hour"],
  points: 24,
  count: null,
  countBasis: null,
  priceMedian: null,
  priceMean: null,
  usdCentsMedian: null,
  usdCentsMean: null,
};

const fileHeaders = {
  "content-type": "application/gzip",
  etag: '"abc"',
  "x-sales-final": "false",
  "x-sales-received-through": "2026-11-27T06:09:15.000Z",
  "x-sales-rows": "2",
};

const ndjson = (rows: unknown[]) =>
  rows.map((row) => JSON.stringify(row)).join("\n") + "\n";

function setup(responses: MockResponseInit | MockResponseInit[]) {
  const mock = createMockFetch(responses);
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
    retry: false,
  });
  return { client, mock };
}

describe("sales.daily", () => {
  it("downloads, decompresses and parses one day's file", async () => {
    const { client, mock } = setup({
      bytes: gzipSync(ndjson([saleRow, pointRow])),
      headers: fileHeaders,
    });
    const file = await client.sales.daily({ game: "cs2", date: "2026-11-26" });
    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/sales/daily?game=cs2&date=2026-11-26",
    );
    expect(mock.calls[0]?.headers["if-none-match"]).toBeUndefined();
    expect(file).toEqual({
      etag: '"abc"',
      final: false,
      receivedThrough: "2026-11-27T06:09:15.000Z",
      rows: [saleRow, pointRow],
    });
    expect(file.rows[1]?.count).toBeNull();
    expect(getMeta(file)?.headers.get("x-sales-rows")).toBe("2");
  });

  it("reads a body the fetch has already decompressed", async () => {
    const { client } = setup({
      text: ndjson([saleRow]),
      headers: { ...fileHeaders, "x-sales-final": "true" },
    });
    const file = await client.sales.daily({ game: "rust", date: "2026-11-25" });
    expect(file.final).toBe(true);
    expect(file.rows).toEqual([saleRow]);
  });

  it("returns null when the file is unchanged", async () => {
    const { client, mock } = setup({ status: 304, headers: fileHeaders });
    const file = await client.sales.daily({
      game: "cs2",
      date: "2026-11-26",
      ifNoneMatch: '"abc"',
    });
    expect(file).toBeNull();
    expect(mock.calls[0]?.headers["if-none-match"]).toBe('"abc"');
  });

  it("throws a ParseError for a malformed line", async () => {
    const { client } = setup({
      bytes: gzipSync(`${JSON.stringify(saleRow)}\n{"date":`),
      headers: fileHeaders,
    });
    await expect(
      client.sales.daily({ game: "cs2", date: "2026-11-26" }),
    ).rejects.toBeInstanceOf(ParseError);
  });

  it("rejects when the caller aborts after the response arrives", async () => {
    const controller = new AbortController();
    const client = new SkinpricerClient({
      apiKey: "test-key",
      retry: false,
      fetch: async () => {
        queueMicrotask(() => controller.abort());
        return new Response(new Uint8Array(gzipSync(ndjson([saleRow]))), {
          headers: fileHeaders,
        });
      },
    });
    await expect(
      client.sales.daily(
        { game: "cs2", date: "2026-11-26" },
        { signal: controller.signal },
      ),
    ).rejects.toMatchObject({ name: "AbortError" });
  });

  it("maps a missing day to NotFoundError", async () => {
    const { client } = setup({
      status: 404,
      json: { statusCode: 404, message: "No daily sales file." },
    });
    await expect(
      client.sales.daily({ game: "cs2", date: "2026-01-01" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

const craftSale: CraftSale = {
  id: "csfloat:1",
  itemName: "AK-47 | Redline (Field-Tested)",
  itemId: "cm1",
  slug: "ak-47-redline-field-tested",
  phase: null,
  venue: "csfloat",
  soldAt: "2026-12-10T12:00:00.000Z",
  price: { amount: "120.00", currency: "USD" },
  usdCents: 12000,
  floatValue: 0.21,
  paintSeed: 661,
  stickers: [
    {
      slot: 0,
      name: "Sticker | Titan (Holo) | Katowice 2014",
      wear: 0,
      canonicalItemId: "st1",
      kitId: 74,
      valueUsdCents: 9000,
      valueBasis: "sale_median_30d",
    },
  ],
  craftTags: ["holo"],
  stickerValue: { usdCents: 9000, basis: "sales" },
  stickerValueReason: null,
  plainCopy: { usdCents: 1500, basis: "sale_median_7d", sales: 12 },
  stickerValueShare: 1.17,
  shareReason: null,
};

function craftPage(
  sales: CraftSale[],
  nextCursor: string | null,
): CraftSalesResponse {
  const summary = {
    craftTag: null,
    sales: 2,
    copies: 2,
    priceUsdCents: { min: 12000, median: 12000, max: 12000 },
    shareSales: 2,
    share: { min: 1.17, median: 1.17, max: 1.17 },
  };
  return {
    from: "2026-09-11T12:00:00.000Z",
    to: "2026-12-10T12:00:00.000Z",
    coverageFrom: "2026-11-19",
    summary: { all: summary, byCraftTag: [{ ...summary, craftTag: "holo" }] },
    sales,
    nextCursor,
  };
}

describe("sales.crafts", () => {
  it("sends every filter to GET /v2/sales/crafts", async () => {
    const page = craftPage([craftSale], "c2");
    const { client, mock } = setup({ json: page });

    const res = await client.sales.crafts({
      sticker: "Katowice 2014",
      craftTag: "holo",
      slots: 4,
      weapon: "AK-47",
      marketHashName: "AK-47 | Redline (Field-Tested)",
      markets: ["csfloat", "dmarket"],
      from: "2026-11-01",
      to: "2026-12-01",
      limit: 100,
      cursor: "c1",
    });

    expect(res).toEqual(page);
    const url = new URL(mock.calls[0]?.url ?? "");
    expect(url.origin + url.pathname).toBe(
      "https://pricing.skinpricer.com/v2/sales/crafts",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      sticker: "Katowice 2014",
      craftTag: "holo",
      slots: "4",
      weapon: "AK-47",
      marketHashName: "AK-47 | Redline (Field-Tested)",
      markets: "csfloat,dmarket",
      from: "2026-11-01",
      to: "2026-12-01",
      limit: "100",
      cursor: "c1",
    });
  });

  it("sends a craft tag alone", async () => {
    const { client, mock } = setup({ json: craftPage([], null) });

    await client.sales.crafts({ craftTag: "5x" });

    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/sales/crafts?craftTag=5x",
    );
  });

  it("follows nextCursor across pages with the same filters", async () => {
    const second = { ...craftSale, id: "dmarket:2", venue: "dmarket" as const };
    const { client, mock } = setup([
      { json: craftPage([craftSale], "c2") },
      { json: craftPage([second], null) },
    ]);

    const ids: string[] = [];
    for await (const sale of client.sales.craftsEach({ sticker: "74" })) {
      ids.push(sale.id);
    }

    expect(ids).toEqual(["csfloat:1", "dmarket:2"]);
    expect(mock.calls.map((call) => call.url)).toEqual([
      "https://pricing.skinpricer.com/v2/sales/crafts?sticker=74",
      "https://pricing.skinpricer.com/v2/sales/crafts?sticker=74&cursor=c2",
    ]);
  });
});
