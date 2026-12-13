import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("SegmentedControl.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "SegmentedControl.module.css"), "utf8");
  const group = /\.group \{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("clips options to the group's corners and draws the ring on the group, so nothing is cut off", () => {
    expect(group).toMatch(/overflow: hidden;/);
    expect(css).toMatch(/\.group:has\(input:focus-visible\) \{\s*outline:/);
    expect(css).not.toMatch(/outline-offset: 2px;[^}]*\}[\s\S]*\.option input:focus-visible/);
  });

  it("draws dividers as shadows outside each option, which the group clips at the start of a row", () => {
    expect(css).not.toMatch(/border-left/);
    expect(/\.option span \{([^}]*)\}/.exec(css)?.[1]).toMatch(
      /box-shadow:\s*-1px 0 0 var\(--lv-muted\),\s*0 -1px 0 var\(--lv-muted\);/,
    );
  });
});
