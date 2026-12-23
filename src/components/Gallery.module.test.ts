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

  const arrow = /(?:^|\n)\.arrow \{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("lets the enlarged picture fill the window, with the arrows over its bottom right corner", () => {
    expect(css).toMatch(/\.viewerPicture \{\s*position: absolute;\s*inset: 0;/);
    expect(arrow).toMatch(/position: absolute;/);
    expect(arrow).toMatch(/bottom: /);
  });

  it("makes both arrows round and sits them together at the right", () => {
    expect(arrow).toMatch(/border-radius: 50%;/);
    expect(arrow).toMatch(/--arrow-size: calc\(var\(--lv-control-height\) \+ var\(--lv-gap-s\)\);/);
    expect(arrow).toMatch(/width: var\(--arrow-size\);/);
    expect(arrow).toMatch(/height: var\(--arrow-size\);/);
    expect(/\.next \{([^}]*)\}/.exec(css)?.[1]).toMatch(/right: var\(--lv-gap-m\);/);
    expect(/\.prev \{([^}]*)\}/.exec(css)?.[1]).toMatch(/right: calc\(.*var\(--arrow-size\)\);/);
  });

  it("keeps the spinner for a larger picture small, in a corner, out of the pointer's way, and still for reduced motion", () => {
    const corner = /\n\.loadingLarger \{([^}]*)\}/.exec(css)?.[1] ?? "";
    for (const rule of ["position: absolute;", "bottom: ", "left: ", "pointer-events: none;"]) {
      expect(corner).toContain(rule);
    }
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.loadingLarger > \* \{\s*animation: breathe /,
    );
  });
});
