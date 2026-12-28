import { describe, expect, expectTypeOf, it } from "vitest";
import {
  NotFoundError,
  SkinpricerClient,
  type SteamFxCurrentResponse,
  type SteamFxHistoryResponse,
  type SteamFxSet,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

const rates = { USD: 1, EUR: 0.934329931, JPY: 161.995267 };

const set = {
  effectiveAt: "2026-12-28T04:35:00.572Z",
  changedAfter: null,
  confirmedAt: "2026-12-28T07:13:34.743Z",
  rates,
  ratesLow: { USD: 1, EUR: 0.934311056, JPY: 161.993677 },
  ratesHigh: { USD: 1, EUR: 0.934348807, JPY: 161.996603 },
} as unknown as SteamFxSet;

function setup(response: MockResponseInit) {
  const mock = createMockFetch(response);
  const client = new SkinpricerClient({
    apiKey: "sk_test_abc",
    fetch: mock.fetch,
    retry: false,
  });
  return { client, mock };
}

describe("steamFx", () => {
  it("reads the current set keyless on the v2 pricing host", async () => {
    const current: SteamFxCurrentResponse = {
      base: "USD",
      fresh: true,
      ...set,
    };
    const { client, mock } = setup({ json: current });
    const res = await client.steamFx.current();
    const url = new URL(mock.calls[0]?.url ?? "");
    expect(url.origin).toBe("https://pricing.skinpricer.com");
    expect(url.pathname).toBe("/v2/public/fx/steam");
    expect(url.search).toBe("");
    expect(mock.calls[0]?.headers.authorization).toBeUndefined();
    expect(res).toEqual(current);
    expectTypeOf(res.rates.EUR).toEqualTypeOf<number>();
  });

  it("throws NotFoundError before the first set is recorded", async () => {
    const { client } = setup({
      status: 404,
      json: {
        success: false,
        error: {
          code: "STEAM_FX_NOT_FOUND",
          message: "No Steam exchange rates collected yet",
          statusCode: 404,
        },
      },
    });
    const error = await client.steamFx.current().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(NotFoundError);
    expect(error).toMatchObject({ code: "STEAM_FX_NOT_FOUND" });
  });

  it("sends the history range as ISO instants", async () => {
    const history: SteamFxHistoryResponse = {
      base: "USD",
      from: "2026-12-01T00:00:00.000Z",
      to: "2026-12-28T00:00:00.000Z",
      sets: [set],
    };
    const { client, mock } = setup({ json: history });
    const res = await client.steamFx.history({
      from: new Date("2026-12-01T00:00:00Z"),
      to: "2026-12-28",
    });
    const url = new URL(mock.calls[0]?.url ?? "");
    expect(url.pathname).toBe("/v2/public/fx/steam/history");
    expect(url.searchParams.get("from")).toBe("2026-12-01T00:00:00.000Z");
    expect(url.searchParams.get("to")).toBe("2026-12-28");
    expect(mock.calls[0]?.headers.authorization).toBeUndefined();
    expect(res.sets[0]?.changedAfter).toBeNull();
  });

  it("omits the range when none is given", async () => {
    const { client, mock } = setup({
      json: { base: "USD", from: "", to: "", sets: [] },
    });
    await client.steamFx.history();
    expect(new URL(mock.calls[0]?.url ?? "").search).toBe("");
  });
});
