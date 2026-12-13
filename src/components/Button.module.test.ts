import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Button.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Button.module.css"), "utf8");
  const rule = (selector: string) =>
    new RegExp(`(?:^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`).exec(
      css,
    )?.[1] ?? "";

  it("gives a link-kind button a 24px target without making it taller", () => {
    expect(rule(".link")).toMatch(/min-height: 0;/);
    expect(rule(".link")).toMatch(/position: relative;/);
    expect(rule(".link::before")).toMatch(/width: max\(100%, 24px\);/);
    expect(rule(".link::before")).toMatch(/height: max\(100%, 24px\);/);
    expect(rule(".link::before")).toMatch(/position: absolute;/);
  });

  it("changes a primary button on hover", () => {
    expect(rule('.primary:hover:not([aria-disabled="true"], :disabled)')).toMatch(/background:/);
  });
});
