import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Tooltip.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Tooltip.module.css"), "utf8");
  it("keeps the tip within a phone's width", () => {
    expect(/\.tip \{([^}]*)\}/.exec(css)?.[1]).toMatch(
      /max-width: min\(240px, calc\(100vw - 32px\)\);/,
    );
  });
});
