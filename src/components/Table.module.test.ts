import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Table.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Table.module.css"), "utf8");
  const cardMode = /@media \(width < 600px\) \{([\s\S]*)\n\}\s*$/.exec(css)?.[1] ?? "";

  it("keeps the caption a block in card mode, so it spans the width instead of shrinking beside the cards", () => {
    expect(cardMode).toMatch(/\n {2}\.table caption \{\s*display: block;\s*\}/);
  });

  it("under the same measured fit, never on cards, stops the box scrolling or cutting anything off, sticks painted headings above the rows, and frees the first column", () => {
    const wide = [...css.matchAll(/@media \(width >= 600px\) \{((?:[^{}]|\{[^{}]*\})*)\}/g)];
    const rules = wide.flatMap(([, body]) =>
      [...(body ?? "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, declarations]) => ({
        selector: selector?.trim() ?? "",
        declarations: declarations ?? "",
      })),
    );
    const fitting = ".stickyHeader[data-fits] > .scroller";
    const headings = `${fitting} > .table > thead > tr > th`;
    const firstColumn = `${fitting} > .table > * > tr > :first-child`;
    expect(rules.map((rule) => rule.selector)).toEqual([fitting, headings, firstColumn]);
    const [box, heading, first] = rules.map(({ declarations }) =>
      declarations
        .split(";")
        .map((declaration) => declaration.trim())
        .filter(Boolean),
    );
    expect(box).toEqual(["overflow-x: visible"]);
    expect(heading).toEqual([
      "position: sticky",
      "top: var(--table-heading-top, 0)",
      "z-index: 2",
      "background: var(--table-bg, var(--lv-bg))",
    ]);
    expect(first).toEqual(["left: auto"]);
    expect(css.match(/\.stickyHeader/g)).toHaveLength(rules.length);
  });
});
