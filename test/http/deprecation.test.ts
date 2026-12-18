import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveConfig, type ClientConfig } from "../../src/config";
import { HttpClient } from "../../src/http/http-client";
import { createMockFetch, type MockResponseInit } from "../helpers/mock-fetch";

function clientFor(
  responses: MockResponseInit | MockResponseInit[],
  overrides: Partial<ClientConfig> = {},
) {
  const mock = createMockFetch(responses);
  const client = new HttpClient(
    resolveConfig({
      apiKey: "sk_test_x",
      baseUrl: "https://pricing.example.com/v1",
      fetch: mock.fetch,
      retry: false,
      ...overrides,
    }),
  );
  return { client, mock };
}

function deprecated(id: string, link = `/v1/changes?id=${id}`) {
  return {
    json: {},
    headers: {
      deprecation: "@1797465600",
      sunset: "Wed, 17 Feb 2027 00:00:00 GMT",
      link: `<${link}>; rel="deprecation"; type="application/json"`,
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("deprecation notices", () => {
  it("warns once per feature with the sunset and the resolved link", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { client } = clientFor([
      deprecated("warn-once"),
      deprecated("warn-once"),
    ]);

    await client.request({ method: "GET", path: "/arbitrage/opportunities" });
    await client.request({ method: "GET", path: "/arbitrage/opportunities" });

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toBe(
      "[skinpricer] GET /v1/arbitrage/opportunities uses a deprecated API feature " +
        "and may be removed from 2027-02-17. See https://pricing.example.com/v1/changes?id=warn-once",
    );
  });

  it("passes each linked feature to onDeprecation instead of warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onDeprecation = vi.fn();
    const { client } = clientFor(
      {
        json: {},
        headers: {
          deprecation: "@1797465600",
          sunset: "Wed, 17 Feb 2027 00:00:00 GMT",
          link:
            '<https://docs.example.com/a>; rel="deprecation", ' +
            '</v1/next>; rel="next", ' +
            "</v1/changes?id=hook-b>; rel=deprecation",
        },
      },
      { hooks: { onDeprecation } },
    );

    await client.request({ method: "GET", path: "/items" });

    expect(warn).not.toHaveBeenCalled();
    expect(onDeprecation.mock.calls.map(([ctx]) => ctx.link)).toEqual([
      "https://docs.example.com/a",
      "https://pricing.example.com/v1/changes?id=hook-b",
    ]);
    expect(onDeprecation.mock.calls[0]?.[0]).toMatchObject({
      method: "GET",
      url: "https://pricing.example.com/v1/items",
      deprecation: "@1797465600",
      sunset: new Date("2027-02-17T00:00:00Z"),
    });
  });

  it("reports a deprecated route without a link or sunset", async () => {
    const onDeprecation = vi.fn();
    const { client } = clientFor(
      { json: {}, headers: { deprecation: "@1797465600" } },
      { hooks: { onDeprecation } },
    );

    await client.request({ method: "GET", path: "/unlinked-route" });

    expect(onDeprecation).toHaveBeenCalledWith(
      expect.objectContaining({ link: null, sunset: null }),
    );
  });

  it("reports the headers on an error response", async () => {
    const onDeprecation = vi.fn();
    const { client } = clientFor(
      {
        ...deprecated("on-error"),
        status: 400,
        json: { statusCode: 400, message: "bad" },
      },
      { hooks: { onDeprecation } },
    );

    await expect(
      client.request({ method: "GET", path: "/arbitrage/opportunities" }),
    ).rejects.toThrow();
    expect(onDeprecation).toHaveBeenCalledTimes(1);
  });

  it("ignores responses without a Deprecation header", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { client } = clientFor({
      json: {},
      headers: { sunset: "Wed, 17 Feb 2027 00:00:00 GMT" },
    });

    await client.request({ method: "GET", path: "/nbbo" });

    expect(warn).not.toHaveBeenCalled();
  });

  it("does not wait for or fail on the hook", async () => {
    const hang = vi.fn(() => new Promise<void>(() => {}));
    const { client } = clientFor(deprecated("hook-hangs"), {
      timeoutMs: 50,
      hooks: { onDeprecation: hang },
    });
    await expect(
      client.request({ method: "GET", path: "/items" }),
    ).resolves.toBeDefined();
    expect(hang).toHaveBeenCalledTimes(1);

    const { client: throwing } = clientFor(deprecated("hook-throws"), {
      hooks: {
        onDeprecation: () => {
          throw new Error("boom");
        },
      },
    });
    await expect(
      throwing.request({ method: "GET", path: "/items" }),
    ).resolves.toBeDefined();
  });

  it("reads space-separated rel values and skips targets that are not URLs", async () => {
    const onDeprecation = vi.fn();
    const { client } = clientFor(
      {
        json: {},
        headers: {
          deprecation: "@1797465600",
          link:
            '<http://[bad/x>; rel="deprecation", ' +
            '</v1/changes?id=rel-list>; rel="sunset deprecation"',
        },
      },
      { hooks: { onDeprecation } },
    );

    await client.request({ method: "GET", path: "/items" });

    expect(onDeprecation.mock.calls.map(([ctx]) => ctx.link)).toEqual([
      "https://pricing.example.com/v1/changes?id=rel-list",
    ]);
  });
});
