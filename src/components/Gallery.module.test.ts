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

  it("lets the enlarged picture fill the window's width, under the arrows, unless the window is much wider than tall", () => {
    const narrow = /@media \(aspect-ratio <= 3 \/ 2\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    expect(narrow).toMatch(/\.viewer \{\s*padding-inline: 0;\s*\}/);
    expect(narrow).toMatch(/\.viewerPicture \{\s*inset: 0;\s*\}/);
    expect(css).toMatch(
      /\.viewerPicture \{\s*position: absolute;\s*inset: 0 calc\(min\(61px, 9vw\) \+ var\(--lv-gap-s\)\);/,
    );
  });

  it("keeps the narrow-window arrows at the same shape as the wide ones", () => {
    const narrow = /@media \(aspect-ratio <= 3 \/ 2\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    expect(narrow).toContain("height: min(60%, calc(min(61px, 9vw) * 256 / 61));");
  });
});
