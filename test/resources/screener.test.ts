import { describe, expect, it } from "vitest";
import {
  SkinpricerClient,
  type ScreenerResponse,
  type ScreenerRow,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

const URL_BASE = "https://pricing.skinpricer.com/v2/screener";

const row: ScreenerRow = {
  canonicalItemId: "cm1",
  marketHashName: "AK-47 | Redline (Field-Tested)",
  phase: "",
  itemType: "SKIN",
  weaponName: "AK-47",
  rarity: "Classified",
  exterior: "FIELD_TESTED",
  isStatTrak: false,
  bestAsk: {
    cents: 2150,
    market: "csfloat",
    observedAt: "2026-12-16T10:00:00.000Z",
    stale: false,
  },
  sales: {
    windowEnd: "2026-12-15",
    sales7d: 41,
    sales30d: 160,
    sales90d: 455,
    median7dCents: 2210,
    median30dCents: 2105,
    median90dCents: 1990,
    median7dVs30d: 0.0499,
    median30dVs90d: 0.0578,
    venues30d: ["csfloat", "steam"],
  },
  sellSpeed: null,
  move1d: null,
  move7d: {
    asOf: "2026-12-16T09:00:00.000Z",
    windowDays: 7,
    from: "2026-12-08",
    to: "2026-12-15",
    direction: "up",
    class: "confirmed",
    change: 0.0848,
    venues: 5,
    agreeing: 4,
    youpinChange: 0.041,
    steamChange: null,
    sales: { window: 42, baseline: 35.5 },
  },
  supply: null,
  risk: null,
  rent: null,
  missing: [
    { factor: "sellSpeed", reason: "no_data" },
    { factor: "move1d", reason: "no_data" },
    { factor: "supply", reason: "input_unavailable" },
    { factor: "risk", reason: "not_in_plan" },
    { factor: "rent", reason: "no_data" },
  ],
};

function page(
  items: ScreenerRow[],
  nextCursor: string | null,
): ScreenerResponse {
  return {
    game: "cs2",
    builtAt: "2026-12-16T10:05:00.000Z",
    rows: 24000,
    inputs: [{ input: "asks", asOf: "2026-12-16T10:00:00.000Z", rows: 24000 }],
    matched: 2,
    excluded: [{ filter: "sellHours", rows: 9000 }],
    sort: "sales30d",
    order: "desc",
    items,
    nextCursor,
    method: ["One row per item with a cash ask."],
  };
}

function setup(responses: MockResponseInit | MockResponseInit[]) {
  const mock = createMockFetch(responses);
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
    retry: false,
  });
  return { client, mock };
}

describe("screener.list", () => {
  it("sends filters, sort and cursor to GET /v2/screener", async () => {
    const body = page([row], "c2");
    const { client, mock } = setup({ json: body });

    const res = await client.screener.list({
      game: "cs2",
      minAskCents: 1000,
      maxAskCents: 5000,
      minSaleMedian7dVs30d: 0.1,
      maxSales30d: 500,
      minSellHours: 0,
      maxSoldWithin24h: 0.9,
      minListingChange30d: -20,
      maxDaysOfSupply: 30,
      minVolatility: 0.1,
      maxDrawdown: 0.5,
      minRentShare: 0.001,
      moveClass: "unconfirmed",
      moveWindow: 1,
      itemType: "SKIN",
      weaponName: "AK-47",
      rarity: "Covert",
      exterior: "FIELD_TESTED",
      isStatTrak: false,
      sort: "moveChange",
      order: "asc",
      limit: 200,
      cursor: "c1",
    });

    expect(res).toEqual(body);
    const url = new URL(mock.calls[0]?.url ?? "");
    expect(url.origin + url.pathname).toBe(URL_BASE);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      game: "cs2",
      minAskCents: "1000",
      maxAskCents: "5000",
      minSaleMedian7dVs30d: "0.1",
      maxSales30d: "500",
      minSellHours: "0",
      maxSoldWithin24h: "0.9",
      minListingChange30d: "-20",
      maxDaysOfSupply: "30",
      minVolatility: "0.1",
      maxDrawdown: "0.5",
      minRentShare: "0.001",
      moveClass: "unconfirmed",
      moveWindow: "1",
      itemType: "SKIN",
      weaponName: "AK-47",
      rarity: "Covert",
      exterior: "FIELD_TESTED",
      isStatTrak: "false",
      sort: "moveChange",
      order: "asc",
      limit: "200",
      cursor: "c1",
    });
  });

  it("sends only the game by default", async () => {
    const { client, mock } = setup({ json: page([], null) });

    await client.screener.list({ game: "cs2" });

    expect(mock.calls[0]?.url).toBe(`${URL_BASE}?game=cs2`);
  });

  it("reads the Rust table, whose rows name the inputs Rust has none of", async () => {
    const rustRow: ScreenerRow = {
      ...row,
      canonicalItemId: "r1",
      marketHashName: "Tempered AK47",
      weaponName: null,
      rarity: null,
      exterior: "NOT_APPLICABLE",
      bestAsk: { ...row.bestAsk, cents: 450, market: "skinport" },
      move7d: null,
      missing: [
        { factor: "sellSpeed", reason: "not_for_game" },
        { factor: "move1d", reason: "not_for_game" },
        { factor: "move7d", reason: "not_for_game" },
        { factor: "supply", reason: "no_data" },
        { factor: "risk", reason: "no_data" },
        { factor: "rent", reason: "not_for_game" },
      ],
    };
    const body: ScreenerResponse = { ...page([rustRow], null), game: "rust" };
    const { client, mock } = setup({ json: body });

    const res = await client.screener.list({ game: "rust", minSales30d: 5 });

    expect(res).toEqual(body);
    expect(mock.calls[0]?.url).toBe(`${URL_BASE}?game=rust&minSales30d=5`);
  });
});

describe("screener.listEach", () => {
  it("follows nextCursor with the same filters", async () => {
    const second = { ...row, canonicalItemId: "cm2" };
    const { client, mock } = setup([
      { json: page([row], "c2") },
      { json: page([second], null) },
    ]);

    const ids: string[] = [];
    for await (const item of client.screener.listEach({
      game: "cs2",
      sort: "askCents",
    })) {
      ids.push(item.canonicalItemId);
    }

    expect(ids).toEqual(["cm1", "cm2"]);
    expect(mock.calls.map((call) => call.url)).toEqual([
      `${URL_BASE}?game=cs2&sort=askCents`,
      `${URL_BASE}?game=cs2&sort=askCents&cursor=c2`,
    ]);
  });
});
