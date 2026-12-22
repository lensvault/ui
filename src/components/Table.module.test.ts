import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Table.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Table.module.css"), "utf8");
  const cardMode = /@media \(width < 600px\) \{([\s\S]*)\n\}\s*$/.exec(css)?.[1] ?? "";

  it("keeps the caption a block in card mode, so it spans the width instead of shrinking beside the cards", () => {
    expect(cardMode).toMatch(/\n {2}\.table caption \{\s*display: block;\s*\}/);
  });

  it("sticks the headings and stops the box scrolling under the same measured fit, never on cards", () => {
    const wide = [...css.matchAll(/@media \(width >= 600px\) \{((?:[^{}]|\{[^{}]*\})*)\}/g)];
    const rules = wide.flatMap(([, body]) =>
      [...(body ?? "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, declarations]) => ({
        selector: selector?.trim() ?? "",
        declarations: declarations ?? "",
      })),
    );
    const selectorsOf = (declaration: string) =>
      rules.filter((rule) => rule.declarations.includes(declaration)).map((rule) => rule.selector);
    const [box, ...otherBoxes] = selectorsOf("overflow-x: visible;");
    const [stuck, ...otherStuck] = selectorsOf("top: var(--table-heading-top, 0);");
    expect([...otherBoxes, ...otherStuck]).toEqual([]);
    expect(box).toBe(".stickyHeader[data-fits] > .scroller");
    expect(stuck).toBe(`${box ?? ""} > .table > thead > tr > th`);
    expect(selectorsOf("position: sticky;")).toEqual([stuck]);
    expect(css.match(/overflow-x: visible;|var\(--table-heading-top|\.stickyHeader/g)).toHaveLength(
      4,
    );
  });
});
