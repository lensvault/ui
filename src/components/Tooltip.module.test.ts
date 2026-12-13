import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Tooltip.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Tooltip.module.css"), "utf8");
  const noScript = /@media \(scripting: none\) \{([\s\S]*)\}\s*$/.exec(css)?.[1] ?? "";

  it("shows a reason as text beside the control when JavaScript is off", () => {
    expect(/\.withReason \{([^}]*)\}/.exec(noScript)?.[1]).toMatch(/display: inline;/);
    expect(noScript).toMatch(/\.withReason \.label \{\s*display: none;/);
  });

  it("keeps the tip within a phone's width", () => {
    expect(/\.tip \{([^}]*)\}/.exec(css)?.[1]).toMatch(
      /max-width: min\(240px, calc\(100vw - 32px\)\);/,
    );
  });
});
