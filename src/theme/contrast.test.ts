import { describe, expect, it } from "vitest";
import { testTheme } from "./test-theme.js";

function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`Not a #rrggbb colour: "${hex}"`);
  const [red, green, blue] = match
    .slice(1)
    .map((pair) => parseInt(pair, 16) / 255)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort(
    (a, b) => b - a,
  );
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

describe("contrastRatio", () => {
  it("matches WCAG's figures for black, white and a mid grey", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1);
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });
});

describe.each(["light", "dark"] as const)("the test theme, %s", (scheme) => {
  const tokens = testTheme[scheme];

  it.each(["bg", "surface", "raised"] as const)(
    "gives the small button's muted border 3:1 against %s",
    (background) => {
      expect(contrastRatio(tokens.muted, tokens[background])).toBeGreaterThanOrEqual(3);
    },
  );
});
