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

  it("lets the enlarged picture fill the window, with the arrows over its bottom right corner", () => {
    expect(css).toMatch(/\.viewerPicture \{\s*position: absolute;\s*inset: 0;/);
    const arrow = /\.arrow \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(arrow).toMatch(/position: absolute;/);
    expect(arrow).toMatch(/bottom: /);
  });

  it("makes both arrows round and sits them together at the right", () => {
    const arrow = /\.arrow \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(arrow).toMatch(/border-radius: 50%;/);
    expect(arrow).toMatch(/width: calc\(var\(--lv-control-height\) \+ var\(--lv-gap-s\)\);/);
    expect(arrow).toMatch(/height: calc\(var\(--lv-control-height\) \+ var\(--lv-gap-s\)\);/);
    expect(/\.next \{([^}]*)\}/.exec(css)?.[1]).toMatch(/right: var\(--lv-gap-m\);/);
    expect(/\.prev \{([^}]*)\}/.exec(css)?.[1]).toMatch(/right: calc\(/);
  });
});
