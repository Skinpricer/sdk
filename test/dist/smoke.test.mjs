// Runs the built package with Node's own loaders. Run `pnpm build` first.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const require = createRequire(import.meta.url);
const distUrl = new URL("../../dist/index.js", import.meta.url);
const fixture = readFileSync(
  new URL("../fixtures/prices-rolling.ndjson", import.meta.url),
  "utf8",
);

const builds = {
  esm: await import(distUrl.href),
  cjs: require("../../dist/index.cjs"),
};

function mockFetch(responses) {
  const queue = [...responses];
  const urls = [];
  const fetch = async (input) => {
    urls.push(String(input));
    const next = queue.shift();
    if (!next) throw new Error("unexpected request");
    return new Response(next.body, {
      status: next.status ?? 200,
      headers: next.headers,
    });
  };
  return { fetch, urls };
}

for (const [format, sdk] of Object.entries(builds)) {
  test(`${format} build`, async (t) => {
    await t.test("makes a JSON call", async () => {
      const mock = mockFetch([
        {
          body: JSON.stringify({ data: [] }),
          headers: { "content-type": "application/json" },
        },
      ]);
      const client = new sdk.SkinpricerClient({
        apiKey: "test-key",
        fetch: mock.fetch,
        retry: false,
      });
      const body = await client.forGame("cs2").items.search({ search: "AK" });
      assert.deepEqual(body.data, []);
      assert.equal(new URL(mock.urls[0]).pathname, "/v2/items");
    });

    await t.test("reads a gzip NDJSON file", async () => {
      const mock = mockFetch([
        {
          body: gzipSync(fixture),
          headers: { "content-type": "application/gzip", etag: '"f00d"' },
        },
      ]);
      const client = new sdk.SkinpricerClient({
        apiKey: "test-key",
        fetch: mock.fetch,
        retry: false,
      });
      const file = await client.prices.rolling({ game: "cs2" });
      assert.equal(file.etag, '"f00d"');
      assert.equal(file.rows.length, fixture.trim().split("\n").length);
    });

    await t.test("throws its own error classes", async () => {
      const mock = mockFetch([
        {
          status: 404,
          body: JSON.stringify({ error: "not found" }),
          headers: { "content-type": "application/json" },
        },
      ]);
      const client = new sdk.SkinpricerClient({
        apiKey: "test-key",
        fetch: mock.fetch,
        retry: false,
      });
      await assert.rejects(
        client.forGame("cs2").items.search({ search: "AK" }),
        (err) =>
          err instanceof sdk.NotFoundError &&
          err instanceof sdk.SkinpricerError,
      );
    });
  });
}

test("bundling centsToUsd alone stays under 1 KB", async () => {
  const result = await build({
    stdin: {
      contents: `import { centsToUsd } from ${JSON.stringify(fileURLToPath(distUrl))};\nconsole.log(centsToUsd(100));`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    minify: true,
    format: "esm",
    write: false,
  });
  const size = result.outputFiles[0].contents.byteLength;
  assert.ok(size < 1024, `bundle is ${size} bytes`);
});
