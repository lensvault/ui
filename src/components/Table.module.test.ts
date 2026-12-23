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

  it("limits the first column by the page's width less its gutters until the table is measured, so rows keep their height", () => {
    expect(css).toMatch(
      /\n\.lead \{[^}]*max-width: calc\(0\.7 \* var\(--table-box-width, calc\(100vw - 2 \* var\(--lv-gap-l\)\)\)\);/,
    );
  });

  it("centres the first heading on the caret's space, level with the other headings", () => {
    expect(css).toMatch(/\n\.table thead \.lead \{\s*align-items: center;\s*\}/);
  });

  it("ties child rows to their parent in forced colours, which drop shadows, with a line that takes no room and isn't on cards", () => {
    const forced =
      /\n@media \(forced-colors: active\) and \(width >= 600px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ??
      "";
    const line = /\.flushChild > td:first-child::before \{([^}]*)\}/.exec(forced)?.[1] ?? "";
    expect(line).toMatch(/position: absolute;/);
    expect(line).toMatch(/border-left: 2px solid;/);
    expect(css.match(/\.flushChild[^{]*::before/g)).toHaveLength(1);
  });

  it("turns a cell button's arrow by the button's own state, so a closed table inside an open row keeps its arrows closed", () => {
    const turned = [
      ...css.matchAll(/\n([^{}\n]*\.expandButton[^{}\n]*) \{\s*transform: rotate\(-90deg\);/g),
    ];
    expect(turned.map(([, selector]) => selector)).toEqual([
      '.expandButton[aria-expanded="true"] svg',
    ]);
  });

  it("outlines a focused row's first cell in forced colours, where it covers the row's own outline", () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\) and \(width >= 600px\) \{\s*\.row:focus-visible > td:first-child \{\s*outline: 2px solid;\s*outline-offset: -2px;\s*\}/,
    );
  });
});
