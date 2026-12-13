import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  getMeta,
  NotFoundError,
  SkinpricerClient,
  type PricesDailyDaysResponse,
  type PricesDailyRow,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

const askAndBid: PricesDailyRow = {
  date: "2026-12-01",
  game: "cs2",
  itemId: "cm1",
  itemName: "AK-47 | Redline (Field-Tested)",
  phase: null,
  market: "csfloat",
  askLowUsdCents: 1410,
  askCloseUsdCents: 1450,
  askCloseAt: "2026-12-01T23:50:00.000Z",
  askListings: 212,
  bidHighUsdCents: 1380,
  bidCloseUsdCents: 1375,
  bidCloseAt: "2026-12-01T23:50:00.000Z",
};

const askOnly: PricesDailyRow = {
  ...askAndBid,
  market: "skinport",
  askListings: null,
  bidHighUsdCents: null,
  bidCloseUsdCents: null,
  bidCloseAt: null,
};

const fileHeaders = {
  "content-type": "application/gzip",
  etag: '"v7"',
  "last-modified": "Wed, 02 Dec 2026 01:04:00 GMT",
  "x-prices-final": "false",
  "x-prices-rows": "2",
};

const days: PricesDailyDaysResponse = {
  game: "cs2",
  days: [
    {
      date: "2026-11-30",
      version: "v6",
      final: true,
      rows: 48210,
      bytes: 1873402,
      generatedAt: "2026-12-02T01:04:00.000Z",
      markets: [
        { market: "csfloat", asks: 20112, bids: 18001, hoursWithReadings: 24 },
        { market: "skinport", asks: 10098, bids: 0, hoursWithReadings: null },
      ],
    },
  ],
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

describe("prices.daily", () => {
  it("downloads, decompresses and parses one day's file", async () => {
    const { client, mock } = setup({
      bytes: gzipSync(ndjson([askAndBid, askOnly])),
      headers: fileHeaders,
    });
    const file = await client.prices.daily({
      game: "cs2",
      date: "2026-12-01",
    });
    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/prices/daily?game=cs2&date=2026-12-01",
    );
    expect(mock.calls[0]?.headers["if-none-match"]).toBeUndefined();
    expect(file).toEqual({
      etag: '"v7"',
      version: "v7",
      final: false,
      rows: [askAndBid, askOnly],
    });
    expect(getMeta(file)?.headers.get("x-prices-rows")).toBe("2");
  });

  it("reads a final file the fetch has already decompressed", async () => {
    const { client } = setup({
      text: ndjson([askOnly]),
      headers: { ...fileHeaders, etag: 'W/"v8"', "x-prices-final": "true" },
    });
    const file = await client.prices.daily({
      game: "rust",
      date: "2026-12-05",
    });
    expect(file).toMatchObject({ version: "v8", final: true });
    expect(file.rows).toEqual([askOnly]);
  });

  it("returns null when the file is unchanged", async () => {
    const { client, mock } = setup({ status: 304, headers: fileHeaders });
    const file = await client.prices.daily({
      game: "cs2",
      date: "2026-12-01",
      ifNoneMatch: '"v7"',
    });
    expect(file).toBeNull();
    expect(mock.calls[0]?.headers["if-none-match"]).toBe('"v7"');
  });

  it("throws a ParseError for a malformed line", async () => {
    const { client } = setup({
      bytes: gzipSync(`${JSON.stringify(askAndBid)}\n{"date":`),
      headers: fileHeaders,
    });
    await expect(
      client.prices.daily({ game: "cs2", date: "2026-12-01" }),
    ).rejects.toMatchObject({
      name: "ParseError",
      message: "Failed to parse a daily closing quotes file line.",
    });
  });

  it("maps a missing day to NotFoundError", async () => {
    const { client } = setup({
      status: 404,
      json: {
        statusCode: 404,
        error: "PRICES_DAILY_NOT_FOUND",
        message: "No daily closing quotes file for cs2 on 2026-01-01.",
      },
    });
    await expect(
      client.prices.daily({ game: "cs2", date: "2026-01-01" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("prices.dailyDays", () => {
  it("lists the days with their versions", async () => {
    const { client, mock } = setup({
      json: days,
      headers: { etag: '"list-1"' },
    });
    const list = await client.prices.dailyDays({
      game: "cs2",
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/prices/daily/days?game=cs2&from=2026-11-01&to=2026-11-30",
    );
    expect(list).toEqual(days);
    expect(getMeta(list)?.headers.get("etag")).toBe('"list-1"');
  });

  it("leaves out the range it is not given", async () => {
    const { client, mock } = setup({ json: { game: "rust", days: [] } });
    await client.prices.dailyDays({ game: "rust" });
    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/prices/daily/days?game=rust",
    );
  });

  it("returns null when the list is unchanged", async () => {
    const { client, mock } = setup({
      status: 304,
      headers: { etag: '"list-1"' },
    });
    const list = await client.prices.dailyDays({
      game: "cs2",
      ifNoneMatch: '"list-1"',
    });
    expect(list).toBeNull();
    expect(mock.calls[0]?.headers["if-none-match"]).toBe('"list-1"');
  });

  it("downloads only the days whose version changed", async () => {
    const held = new Map([
      ["2026-11-29", "v5"],
      ["2026-11-30", "v5"],
    ]);
    const listed: PricesDailyDaysResponse = {
      game: "cs2",
      days: [
        { ...days.days[0]!, date: "2026-11-29", version: "v5" },
        { ...days.days[0]!, date: "2026-11-30", version: "v6" },
      ],
    };
    const { client, mock } = setup([
      { json: listed },
      {
        bytes: gzipSync(ndjson([askAndBid])),
        headers: { ...fileHeaders, etag: '"v6"' },
      },
    ]);
    const list = await client.prices.dailyDays({ game: "cs2" });
    for (const day of list.days) {
      if (held.get(day.date) === day.version) continue;
      const file = await client.prices.daily({ game: "cs2", date: day.date });
      held.set(day.date, file.version ?? day.version);
    }
    expect(mock.calls.map((call) => call.url)).toEqual([
      "https://pricing.skinpricer.com/v2/prices/daily/days?game=cs2",
      "https://pricing.skinpricer.com/v2/prices/daily?game=cs2&date=2026-11-30",
    ]);
    expect(held.get("2026-11-30")).toBe("v6");
  });
});
