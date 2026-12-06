import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Gallery.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Gallery.module.css"), "utf8");
  const pictures = /\.enlarge img,\s*\.viewer img \{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("sizes pictures from their own shape, so width and height attributes can't stretch them", () => {
    expect(pictures).toMatch(/width: auto;/);
    expect(pictures).toMatch(/height: auto;/);
    expect(pictures).toMatch(/max-width: 100%;/);
    expect(pictures).toMatch(/max-height: 100%;/);
  });
});
