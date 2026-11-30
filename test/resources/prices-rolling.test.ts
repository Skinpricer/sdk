import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getMeta,
  ParseError,
  ServerError,
  SkinpricerClient,
  type PricesRollingRow,
} from "../../src";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

const fixture = readFileSync(
  new URL("../fixtures/prices-rolling.ndjson", import.meta.url),
  "utf8",
);

const fileHeaders = {
  "content-type": "application/gzip",
  etag: '"f00d"',
  "x-rolling-window-end": "2026-11-27",
  "x-rolling-received-through": "2026-11-28T06:39:15.000Z",
  "x-rolling-rows": "3",
};

function setup(responses: MockResponseInit | MockResponseInit[]) {
  const mock = createMockFetch(responses);
  const client = new SkinpricerClient({
    apiKey: "test-key",
    fetch: mock.fetch,
    retry: false,
  });
  return { client, mock };
}

/** NDJSON of `{"i":n}` rows and one long line, exactly `length` bytes. */
function paddedNdjson(length: number): string {
  const lines: string[] = [];
  let size = 0;
  for (let i = 0; size < length - 200_000; i += 1) {
    const line = `${JSON.stringify({ i })}\n`;
    lines.push(line);
    size += line.length;
  }
  const last = `{"pad":""}\n`;
  lines.push(
    last.replace('""', `"${"x".repeat(length - size - last.length)}"`),
  );
  return lines.join("");
}

describe("prices.rolling", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("downloads, decompresses and parses the file", async () => {
    const { client, mock } = setup({
      bytes: gzipSync(fixture),
      headers: fileHeaders,
    });
    const file = await client.prices.rolling({ game: "cs2" });
    expect(mock.calls[0]?.url).toBe(
      "https://pricing.skinpricer.com/v2/prices/rolling?game=cs2",
    );
    expect(mock.calls[0]?.headers["if-none-match"]).toBeUndefined();
    expect(file.etag).toBe('"f00d"');
    expect(file.windowEnd).toBe("2026-11-27");
    expect(file.receivedThrough).toBe("2026-11-28T06:39:15.000Z");
    expect(getMeta(file)?.headers.get("x-rolling-rows")).toBe("3");
    expect(file.rows).toEqual(
      fixture
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line) as PricesRollingRow),
    );

    const [ask, sales, points] = file.rows;
    expect(ask).toMatchObject({ kind: "ask", countBasis: "days" });
    expect(ask?.windows["90d"]).toEqual({
      count: 0,
      median: null,
      usdCentsMedian: null,
      completeness: "complete",
    });
    expect(sales).toMatchObject({ evidence: "sales", currency: "CNY" });
    expect(sales?.windows["7d"].median).toBe("102.5");
    expect(sales?.windows["90d"].completeness).toBe("partial_window");
    expect(points).toMatchObject({ evidence: "points", countBasis: "units" });
    expect(points?.windows["7d"].median).toBeNull();
  });

  it("reads a file of several gzip members", async () => {
    const lines = fixture.split(/(?<=\n)/);
    const { client } = setup({
      bytes: Buffer.concat(lines.map((line) => gzipSync(line))),
      headers: fileHeaders,
    });
    const file = await client.prices.rolling({ game: "cs2" });
    expect(file.rows.map((row) => row.market)).toEqual([
      "csfloat",
      "youpin",
      "steamcommunity",
    ]);
  });

  it("reads a line split across two gzip members", async () => {
    const text = Buffer.from(`${fixture}{"itemName":"Süd"}\n`);
    const cut = text.indexOf("ü") + 1;
    const { client } = setup({
      bytes: Buffer.concat([
        gzipSync(text.subarray(0, cut)),
        gzipSync(text.subarray(cut)),
      ]),
      headers: fileHeaders,
    });
    const file = await client.prices.rolling({ game: "cs2" });
    expect(file.rows).toHaveLength(4);
    expect(file.rows[3]).toEqual({ itemName: "Süd" });
  });

  it("drops a byte order mark only at the start of the file", async () => {
    const { client } = setup({
      bytes: gzipSync(`\uFEFF${fixture}`),
      headers: fileHeaders,
    });
    const file = await client.prices.rolling({ game: "cs2" });
    expect(file.rows).toHaveLength(3);

    const later = setup({
      bytes: Buffer.concat([gzipSync(fixture), gzipSync("\uFEFF{}\n")]),
      headers: fileHeaders,
    });
    await expect(
      later.client.prices.rolling({ game: "cs2" }),
    ).rejects.toMatchObject({ name: "ParseError", responseBody: "\uFEFF{}" });
  });

  it("reads a body the fetch has already decompressed", async () => {
    const { client } = setup({ text: fixture, headers: fileHeaders });
    const file = await client.prices.rolling({ game: "rust" });
    expect(file.rows).toHaveLength(3);
  });

  it("returns null when the file is unchanged", async () => {
    const { client, mock } = setup({
      status: 304,
      headers: { etag: '"f00d"' },
    });
    const file = await client.prices.rolling({
      game: "cs2",
      ifNoneMatch: '"f00d"',
    });
    expect(file).toBeNull();
    expect(mock.calls[0]?.headers["if-none-match"]).toBe('"f00d"');
  });

  it("throws a ServerError with Retry-After before the first build", async () => {
    const { client } = setup({
      status: 503,
      headers: { "retry-after": "300" },
      json: {
        statusCode: 503,
        error: "PRICES_ROLLING_UNAVAILABLE",
        message: "The rolling statistics file for cs2 has not been built yet.",
      },
    });
    const error = await client.prices
      .rolling({ game: "cs2" })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ServerError);
    expect(error).toMatchObject({
      status: 503,
      rateLimit: { retryAfterSeconds: 300 },
    });
  });

  it("rejects a corrupt gzip body", async () => {
    const body = gzipSync(fixture);
    const { client } = setup({
      bytes: body.subarray(0, body.length - 8),
      headers: fileHeaders,
    });
    await expect(client.prices.rolling({ game: "cs2" })).rejects.toThrow();
  });

  it("throws a ParseError for a malformed line", async () => {
    const { client } = setup({
      bytes: gzipSync(`${fixture}{"game":`),
      headers: fileHeaders,
    });
    await expect(client.prices.rolling({ game: "cs2" })).rejects.toBeInstanceOf(
      ParseError,
    );
  });

  it("throws a ParseError that carries the line and request id", async () => {
    const { client } = setup({
      bytes: gzipSync(`${fixture}{"game":\n`),
      headers: { ...fileHeaders, "x-request-id": "req-1" },
    });
    const error = await client.prices
      .rolling({ game: "cs2" })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ParseError);
    expect(error).toMatchObject({
      message: "Failed to parse a rolling statistics file line.",
      status: 200,
      responseBody: '{"game":',
      requestId: "req-1",
    });
  });

  it("skips a gzip header sequence inside a member", async () => {
    // The trailer stores the length 0x00088b1f as 1f 8b 08 00.
    const text = paddedNdjson(0x88b1f);
    const member = gzipSync(text);
    expect(member.subarray(-4)).toEqual(Buffer.from([0x1f, 0x8b, 0x08, 0x00]));
    const { client } = setup({
      bytes: Buffer.concat([member, gzipSync(fixture)]),
      headers: fileHeaders,
    });
    const file = await client.prices.rolling({ game: "cs2" });
    const lines = text.trim().split("\n").length;
    expect(file.rows).toHaveLength(lines + 3);
    expect(file.rows[0]).toEqual({ i: 0 });
    expect(file.rows[lines]).toMatchObject({ market: "csfloat" });
  });

  it("rejects with the abort reason when aborted during decoding", async () => {
    const controller = new AbortController();
    const reason = new Error("stop");
    let members = 0;
    const Native = globalThis.DecompressionStream;
    vi.stubGlobal(
      "DecompressionStream",
      class extends Native {
        constructor(format: CompressionFormat) {
          super(format);
          members += 1;
          if (members === 2) controller.abort(reason);
        }
      },
    );
    const lines = fixture.split(/(?<=\n)/);
    const { client } = setup({
      bytes: Buffer.concat(lines.map((line) => gzipSync(line))),
      headers: fileHeaders,
    });
    await expect(
      client.prices.rolling({ game: "cs2" }, { signal: controller.signal }),
    ).rejects.toBe(reason);
    expect(members).toBe(2);
  });
});
