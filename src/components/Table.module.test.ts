import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Table.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Table.module.css"), "utf8");
  const cardMode = /@media \(width < 600px\) \{([\s\S]*)\n\}\s*$/.exec(css)?.[1] ?? "";

  it("keeps the caption a block in card mode, so it spans the width instead of shrinking beside the cards", () => {
    expect(cardMode).toMatch(/\n {2}\.table caption \{\s*display: block;\s*\}/);
  });

  it("stops the box scrolling for sticky headings only while no column is cut off", () => {
    const clipped = [...css.matchAll(/([^{}]*)\{\s*overflow-x: clip;/g)].map(([, selector]) =>
      selector?.trim(),
    );
    expect(clipped).toEqual([".stickyHeader:not([data-cut-start], [data-cut-end]) .scroller"]);
  });

  it("leaves the cards out of sticky headings", () => {
    expect(cardMode).not.toContain("stickyHeader");
    const rules = [...css.matchAll(/@media ([^{]+) \{((?:[^{}]|\{[^{}]*\})*)\}/g)]
      .filter(([, , body]) => body?.includes(".stickyHeader"))
      .map(([, query]) => query);
    expect(rules).toEqual(["(width >= 600px)", "(scripting: enabled) and (width >= 600px)"]);
    expect(css.match(/\.stickyHeader/g)).toHaveLength(3);
  });
});
