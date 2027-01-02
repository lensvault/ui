import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Toggle.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Toggle.module.css"), "utf8");

  it("dims a disabled switch without fading its focus ring", () => {
    const faded = [...css.matchAll(/([^{}]+)\{[^}]*opacity:/g)].flatMap(([, selectors = ""]) =>
      selectors.split(",").map((selector) => selector.trim()),
    );
    expect(faded).not.toEqual([]);
    expect(faded.filter((selector) => !selector.endsWith("+ span"))).toEqual([]);
  });
});
