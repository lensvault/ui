import { describe, expect, it } from "vitest";
import { placeTip } from "./Tooltip.js";

const view = { widthPx: 360, heightPx: 640 };
const tip = { widthPx: 200, heightPx: 30 };

describe("placeTip", () => {
  it("centres the tip below its control", () => {
    expect(placeTip({ top: 100, bottom: 140, left: 130, width: 100 }, tip, view)).toEqual({
      topPx: 146,
      leftPx: 80,
    });
  });

  it("keeps the tip inside the window at either edge", () => {
    expect(placeTip({ top: 100, bottom: 140, left: 0, width: 40 }, tip, view).leftPx).toBe(16);
    expect(placeTip({ top: 100, bottom: 140, left: 320, width: 40 }, tip, view).leftPx).toBe(144);
  });

  it("puts the tip above its control when there's no room below", () => {
    expect(placeTip({ top: 590, bottom: 630, left: 130, width: 100 }, tip, view).topPx).toBe(554);
  });

  it("keeps the tip inside the window's top margin when it fits neither below nor above", () => {
    const tallTip = { widthPx: 200, heightPx: 300 };
    expect(placeTip({ top: 200, bottom: 400, left: 130, width: 100 }, tallTip, view).topPx).toBe(
      16,
    );
  });
});
