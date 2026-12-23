import { describe, expect, it } from "vitest";
import { pictureFiles } from "./picture-files.js";

const urls = (srcSet: string) =>
  pictureFiles({ src: "/src.jpg", srcSet }).map(({ url, widthPx }) => [url, widthPx]);

describe("pictureFiles", () => {
  it("lists files by width, the largest last, whatever order they came in", () => {
    expect(urls("/b.jpg 1600w, /a.jpg 640w,/c.jpg 1024w")).toEqual([
      ["/a.jpg", 640],
      ["/c.jpg", 1024],
      ["/b.jpg", 1600],
    ]);
  });

  it("lists files by pixel density, whose widths it can't know", () => {
    expect(urls("/dense.jpg 2x, /plain.jpg")).toEqual([
      ["/plain.jpg", undefined],
      ["/dense.jpg", undefined],
    ]);
  });

  it("adds src as the 1x file, as a browser does, unless there is one or the list has widths", () => {
    expect(pictureFiles({ src: "/a.jpg", srcSet: "/a@2x.jpg 2x" })).toEqual([
      { url: "/a.jpg" },
      { url: "/a@2x.jpg", srcSet: "/a@2x.jpg 2x" },
    ]);
    expect(urls("/a@2x.jpg 2x, /a.jpg 1x").map(([url]) => url)).toEqual(["/a.jpg", "/a@2x.jpg"]);
    expect(urls("/a.jpg 640w").map(([url]) => url)).toEqual(["/a.jpg"]);
  });

  it("takes entries that give a height too, before or after the width", () => {
    expect(urls("/a.jpg 640w 480h, /b.jpg 1200h 1600w")).toEqual([
      ["/a.jpg", 640],
      ["/b.jpg", 1600],
    ]);
  });

  it.each([
    "2X",
    "foo",
    "-2x",
    "1.5w",
    "640w 2x",
    "2x 480h",
    "480h",
    "640 w",
    "0w",
    "640w 0h",
    "480h 640w 480h",
    "2147483648w",
    "640w 2147483648h",
    "1e400x",
    "2x(a, b)",
    "(a, b) 2x",
  ])("passes over an entry with the invalid descriptor %s, as a browser does", (descriptor) => {
    expect(urls(`/bad.jpg ${descriptor}, /a.jpg 640w`)).toEqual([["/a.jpg", 640]]);
    expect(urls(`/bad.jpg ${descriptor}`)).toEqual([["/src.jpg", undefined]]);
  });

  it.each(["2147483647w", "640w 2147483647h", "1e39x", "0x", "-0x"])(
    "keeps an entry with the unlikely descriptor %s, as a browser does",
    (descriptor) => {
      expect(urls(`/odd.jpg ${descriptor}`).map(([url]) => url)).toContain("/odd.jpg");
    },
  );

  it("takes the first of two entries of the same size, as a browser does", () => {
    expect(urls("/a.jpg 640w, /b.jpg 1600w, /c.jpg 1600w")).toEqual([
      ["/a.jpg", 640],
      ["/b.jpg", 1600],
    ]);
    expect(urls("/a.jpg, /b.jpg 2x, /c.jpg 2x, /d.jpg 1x").map(([url]) => url)).toEqual([
      "/a.jpg",
      "/b.jpg",
    ]);
  });

  it("skips empty entries and reads an entry without a descriptor as 1x", () => {
    expect(pictureFiles({ src: "/src.jpg", srcSet: " ,, /a.jpg,, /b.jpg 1.5x , " })).toEqual([
      { url: "/a.jpg", srcSet: "/a.jpg 1x" },
      { url: "/b.jpg", srcSet: "/b.jpg 1.5x" },
    ]);
  });

  it("keeps commas inside an address", () => {
    expect(urls("/w_800,h_600/a.jpg 800w, /w_400,h_300/a.jpg 400w")).toEqual([
      ["/w_400,h_300/a.jpg", 400],
      ["/w_800,h_600/a.jpg", 800],
    ]);
  });

  it("keeps each file's own entry, which decides the size it shows at", () => {
    expect(pictureFiles({ src: "/a.jpg", srcSet: "/a.jpg 640w" })[0]?.srcSet).toBe("/a.jpg 640w");
  });

  it("is the one file of a picture without a srcSet", () => {
    expect(pictureFiles({ src: "/only.jpg" })).toEqual([{ url: "/only.jpg" }]);
    expect(pictureFiles({ src: "/only.jpg", srcSet: "" })).toEqual([{ url: "/only.jpg" }]);
  });
});
