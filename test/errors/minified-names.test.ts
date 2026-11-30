import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const entry = fileURLToPath(new URL("../../src/index.ts", import.meta.url));

async function importMinified(): Promise<Record<string, unknown>> {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    format: "esm",
    platform: "neutral",
    write: false,
  });
  const code = result.outputFiles[0]!.text;
  return (await import(
    `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
  )) as Record<string, unknown>;
}

const names = [
  "SkinpricerError",
  "APIError",
  "ValidationError",
  "AuthenticationError",
  "PermissionError",
  "FeatureNotAvailableError",
  "NotFoundError",
  "RateLimitError",
  "ServerError",
  "NetworkError",
  "TimeoutError",
  "ConfigurationError",
  "ParseError",
];

describe("error names", () => {
  it("survive a minified build", async () => {
    const sdk = await importMinified();
    for (const name of names) {
      const ErrorClass = sdk[name] as new (message: string) => Error;
      expect(ErrorClass.name).not.toBe(name);
      expect(new ErrorClass("x").name).toBe(name);
    }
  });
});
