import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Popover.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Popover.module.css"), "utf8");
  const button = /\.button \{([^}]*)\}/.exec(css)?.[1] ?? "";
  const panel = /\.panel \{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("inherits the whole font so the button keeps the text's line height", () => {
    expect(button).toMatch(/font: inherit;/);
  });

  it("sets the panel's whole font, so it isn't bold or italic from the text around it", () => {
    expect(panel).toMatch(/font: 400 14px\/1\.5 var\(--lv-font\);/);
  });

  it("undoes what the browser sets on a popover, so the panel looks the same in the top layer", () => {
    expect(panel).toMatch(/inset: auto;/);
    expect(panel).toMatch(/margin: 0;/);
    expect(panel).toMatch(/ color: var\(--lv-ink\);/);
  });

  it("doesn't scroll the page from the end of a tall panel", () => {
    expect(panel).toMatch(/overscroll-behavior: contain;/);
  });

  it("holds the content's floats, so that one growing places the panel again", () => {
    expect(css).toMatch(/\.content \{\s*display: flow-root;/);
  });

  it("keeps the 14px size after inheriting the font", () => {
    expect(button.indexOf("font-size: 14px;")).toBeGreaterThan(button.indexOf("font: inherit;"));
  });

  it("keeps a link's bold weight after inheriting the font", () => {
    expect(button.indexOf("font-weight: 700;")).toBeGreaterThan(button.indexOf("font: inherit;"));
  });
});
