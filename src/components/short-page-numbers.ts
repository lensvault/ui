export type PageSlot = number | "gap";

const mostSlots = 9;
const slotsAtAnEnd = 7;
const slotsEachSide = 2;

const range = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

export function shortPageNumbers(pageCount: number, currentPage: number): PageSlot[] {
  if (pageCount <= mostSlots) return range(1, pageCount);
  if (currentPage <= slotsAtAnEnd - slotsEachSide) {
    return [...range(1, slotsAtAnEnd), "gap", pageCount];
  }
  const firstAtEnd = pageCount - slotsAtAnEnd + 1;
  if (currentPage >= firstAtEnd + slotsEachSide) return [1, "gap", ...range(firstAtEnd, pageCount)];
  return [
    1,
    "gap",
    ...range(currentPage - slotsEachSide, currentPage + slotsEachSide),
    "gap",
    pageCount,
  ];
}
