import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error The generator is a plain ES module without type declarations.
import { generate, OUTPUT } from "../scripts/generate-python-types.mjs";

describe("Python types", () => {
  it("are generated from the current TypeScript types", () => {
    expect(readFileSync(OUTPUT, "utf8")).toBe((generate as () => string)());
  });
});
