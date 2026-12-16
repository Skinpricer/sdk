import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APIError,
  NetworkError,
  ParseError,
  PermissionError,
  RateLimitError,
  getMeta,
  type SalesStreamChangesResponse,
  type SalesStreamHello,
  type SalesStreamMessage,
  type SalesStreamParams,
  type SalesStreamSale,
} from "../../src";
import { setupStream } from "../helpers/mock-websocket";

const filter: SalesStreamParams = {
  game: "cs2",
  markets: ["skinport", "marketcsgo"],
  lanes: ["feed", "history"],
  minPriceCents: 0,
};
const sale: SalesStreamSale = {
  id: "120-1",
  game: "cs2",
  market: "skinport",
  lane: "feed",
  saleKey: "n:123",
  occurrence: 0,
  canonicalItemId: null,
  marketHashName: "AK-47 | Redline (Field-Tested)",
  phase: null,
  paintIndex: 282,
  price: { amount: "25.50", currency: "USD" },
  usdCents: 2550,
  usdBasis: "native",
  quantity: null,
  side: "sell_listing",
  soldAt: "2026-12-01T00:00:00Z",
  timeBasis: "provider_utc",
  receivedAt: "2026-12-01T00:00:01Z",
  floatValue: null,
  paintSeed: null,
};
const hello: SalesStreamHello = {
  type: "hello",
  game: "cs2",
  after: null,
  head: "150-0",
  filter: { markets: null, lanes: ["feed"], minPriceCents: null },
  retentionSeconds: 3600,
};

describe("sales.poll", () => {
  it("follows the scanned position through an empty page and stops at complete", async () => {
    const first: SalesStreamChangesResponse = {
      game: "cs2",
      after: null,
      cursor: "110-0",
      complete: false,
      retentionSeconds: 3600,
      sales: [],
    };
    const last = {
      ...first,
      after: first.cursor,
      cursor: "130-0",
      sales: [sale],
      complete: true,
    };
    const { client, mock } = setupStream([
      { json: first },
      { json: last, headers: { "x-request-id": "final" } },
    ]);
    const pages = [];
    for await (const page of client.sales.poll({ ...filter, limit: 1 })) {
      pages.push(page);
    }
    expect(pages).toEqual([first, last]);
    expect(getMeta(pages[1])?.requestId).toBe("final");
    expect(mock.calls.map(({ url }) => url)).toEqual([
      "https://pricing.skinpricer.com/v2/sales/stream/changes?game=cs2&markets=skinport%2Cmarketcsgo&lanes=feed%2Chistory&minPriceCents=0&limit=1",
      "https://pricing.skinpricer.com/v2/sales/stream/changes?game=cs2&after=110-0&markets=skinport%2Cmarketcsgo&lanes=feed%2Chistory&minPriceCents=0&limit=1",
    ]);
  });

  it("preserves the last page before a 429 and reports an expired cursor", async () => {
    const { client, mock } = setupStream([
      { json: { cursor: "110-0", complete: false, sales: [] } },
      { status: 429, headers: { "retry-after": "57" }, json: {} },
      {
        status: 410,
        json: { success: false, error: { code: "SALES_STREAM_RESET" } },
      },
    ]);
    const pages = client.sales.poll({ game: "rust", after: "100-0" });
    expect((await pages.next()).value.cursor).toBe("110-0");
    await expect(pages.next()).rejects.toMatchObject({
      name: RateLimitError.name,
      retryAfterSeconds: 57,
    });
    await expect(
      client.sales.changes({ game: "rust", after: "100-0" }),
    ).rejects.toMatchObject({
      name: APIError.name,
      status: 410,
      code: "SALES_STREAM_RESET",
    });
    expect(mock.calls).toHaveLength(3);
  });

  it("rejects an incomplete page that repeats its cursor", async () => {
    const { client } = setupStream({
      json: { cursor: "110-0", complete: false, sales: [] },
    });
    await expect(
      client.sales.poll({ game: "cs2", after: "110-0" }).next(),
    ).rejects.toBeInstanceOf(ParseError);
  });
});

describe("sales.stream", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("resumes replay from the processed position and drops it only on reset", async () => {
    vi.useFakeTimers();
    const { client, sockets, scripts } = setupStream();
    const controller = new AbortController();
    const messages: SalesStreamMessage[] = [];
    const replay = { ...hello, after: "100-0" };
    const batch = {
      type: "sales",
      game: "cs2",
      cursor: "130-0",
      sales: [sale],
    };
    const idle = { type: "cursor", game: "cs2", cursor: "140-0" };
    const reset = { type: "reset", game: "cs2", reason: "cursor_expired" };
    scripts.push(
      (s) => {
        s.send(replay);
        s.serverClose(1012);
      },
      (s) => {
        s.send(replay);
        s.send(batch);
        s.serverClose(4008);
      },
      (s) => {
        s.send(idle);
        s.fail();
      },
      (s) => s.send(reset),
      (s) => {
        s.send(hello);
        s.serverClose(1012);
      },
      (s) => s.serverClose(4009),
      () => controller.abort(),
    );
    const done = client.sales.stream(
      { ...filter, after: "100-0" },
      {
        signal: controller.signal,
        onMessage: async (message) => {
          if (message.type === "hello")
            await new Promise((resolve) => setTimeout(resolve, 5));
          messages.push(message);
        },
      },
    );
    await vi.runAllTimersAsync();
    await done;
    expect(messages).toEqual([replay, replay, batch, idle, reset, hello]);
    expect(
      sockets.map((s) => new URL(s.url).searchParams.get("after")),
    ).toEqual(["100-0", "100-0", "130-0", "140-0", null, hello.head, null]);
    for (const socket of sockets) {
      const url = new URL(socket.url);
      url.searchParams.delete("after");
      expect(url.href).toBe(
        "wss://pricing.skinpricer.com/v2/sales/stream?game=cs2&markets=skinport%2Cmarketcsgo&lanes=feed%2Chistory&minPriceCents=0",
      );
      expect(socket.headers.Authorization).toBe("Bearer test-key");
    }
    expect(sockets.at(-1)?.closedWith).toBe(1000);
  });

  it("replays from the last handled cursor when the local buffer fills", async () => {
    vi.useFakeTimers();
    const { client, scripts, sockets } = setupStream();
    const controller = new AbortController();
    const cursors: string[] = [];
    scripts.push(
      (s) => {
        for (let i = 1; i <= 100; i++)
          s.send({ type: "cursor", game: "cs2", cursor: i + "-0" });
      },
      () => controller.abort(),
    );
    const done = client.sales.stream(filter, {
      signal: controller.signal,
      onMessage: (message) => {
        if (message.type === "cursor") cursors.push(message.cursor);
      },
    });
    await vi.runAllTimersAsync();
    await done;
    expect(cursors.length).toBeGreaterThan(0);
    expect(cursors.length).toBeLessThan(100);
    expect(new URL(sockets[1]!.url).searchParams.get("after")).toBe(
      cursors.at(-1),
    );
  });

  it("stops when the key is no longer admitted", async () => {
    const { client, scripts } = setupStream();
    scripts.push((s) => s.serverClose(4003));
    await expect(
      client.sales.stream(filter, { onMessage: vi.fn() }),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("stops after ten failed opens", async () => {
    vi.useFakeTimers();
    const { client, scripts, sockets } = setupStream();
    for (let i = 0; i < 10; i++) scripts.push((s) => s.fail());
    const done = expect(
      client.sales.stream(filter, { onMessage: vi.fn() }),
    ).rejects.toBeInstanceOf(NetworkError);
    await vi.runAllTimersAsync();
    await done;
    expect(sockets).toHaveLength(10);
  });

  it("closes on a bad frame or a failed handler without delivering queued messages", async () => {
    const { client, scripts, sockets } = setupStream();
    scripts.push(
      (s) => s.send({ type: "sales", game: "cs2", sales: [sale] }),
      (s) => {
        s.send(hello);
        s.send({ type: "cursor", game: "cs2", cursor: "130-0" });
      },
    );
    const error = new Error("could not save sales");
    const onMessage = vi.fn().mockRejectedValue(error);
    await expect(
      client.sales.stream(filter, { onMessage }),
    ).rejects.toBeInstanceOf(ParseError);
    await expect(client.sales.stream(filter, { onMessage })).rejects.toBe(
      error,
    );
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(sockets.map((s) => s.closedWith)).toEqual([1000, 1000]);
  });

  it("cancels a pending reconnect", async () => {
    vi.useFakeTimers();
    const { client, scripts, sockets } = setupStream();
    const controller = new AbortController();
    scripts.push((s) => s.fail());
    const done = client.sales.stream(filter, {
      signal: controller.signal,
      onMessage: vi.fn(),
    });
    await vi.advanceTimersByTimeAsync(100);
    controller.abort();
    await vi.runAllTimersAsync();
    await done;
    expect(sockets).toHaveLength(1);
  });
});
