// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Gallery } from "./Gallery.js";

describe("Gallery where there is no window", () => {
  it.each([
    ["widths", "/a-640.jpg 640w, /a-1600.jpg 1600w"],
    ["densities", "/a-2x.jpg 2x"],
    ["one file", undefined],
  ])("renders a picture with %s", (_, srcSet) => {
    expect(Reflect.has(globalThis, "window")).toBe(false);
    const html = renderToString(
      <Gallery pictures={[{ src: "/a.jpg", srcSet, alt: "Front" }]} label="Photos" />,
    );
    expect(html).toContain('src="/a.jpg"');
  });
});
