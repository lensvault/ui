import { describe, expect, it } from "vitest";
import { shortPageNumbers } from "./short-page-numbers.js";

const shown = (pageCount: number, currentPage: number) =>
  shortPageNumbers(pageCount, currentPage)
    .map((slot) => (slot === "gap" ? "…" : String(slot)))
    .join(" ");

describe("shortPageNumbers", () => {
  it.each([
    [1, 1, "1"],
    [9, 5, "1 2 3 4 5 6 7 8 9"],
    [10, 5, "1 2 3 4 5 6 7 … 10"],
    [10, 6, "1 … 4 5 6 7 8 9 10"],
    [23, 2, "1 2 3 4 5 6 7 … 23"],
    [23, 5, "1 2 3 4 5 6 7 … 23"],
    [23, 6, "1 … 4 5 6 7 8 … 23"],
    [23, 18, "1 … 16 17 18 19 20 … 23"],
    [23, 19, "1 … 17 18 19 20 21 22 23"],
    [23, 22, "1 … 17 18 19 20 21 22 23"],
  ])("of %i pages on page %i shows %s", (pageCount, currentPage, expected) => {
    expect(shown(pageCount, currentPage)).toBe(expected);
  });

  it("always fills nine places past nine pages, with every gap standing for two pages or more", () => {
    for (let pageCount = 10; pageCount <= 40; pageCount += 1) {
      for (let currentPage = 1; currentPage <= pageCount; currentPage += 1) {
        const slots = shortPageNumbers(pageCount, currentPage);
        expect(slots).toHaveLength(9);
        expect(slots).toContain(currentPage);
        const pages = slots.filter((slot) => slot !== "gap");
        const jumps = pages.slice(1).map((page, index) => page - (pages[index] ?? 0));
        expect(jumps.filter((jump) => jump === 2)).toEqual([]);
        expect(jumps.filter((jump) => jump > 2)).toHaveLength(slots.length - pages.length);
      }
    }
  });
});
