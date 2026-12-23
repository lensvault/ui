import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Spinner } from "./Spinner.js";

describe("Gallery.module.css", () => {
  const css = readFileSync(join(import.meta.dirname, "Gallery.module.css"), "utf8");
  const pictures = /\.enlarge img,\s*\.viewer img \{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("sizes pictures from their own shape, so width and height attributes can't stretch them", () => {
    expect(pictures).toMatch(/width: auto;/);
    expect(pictures).toMatch(/height: auto;/);
    expect(pictures).toMatch(/max-width: 100%;/);
    expect(pictures).toMatch(/max-height: 100%;/);
  });

  const arrow = /(?:^|\n)\.arrow \{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("lets the enlarged picture fill the window, with the arrows over its bottom right corner", () => {
    expect(css).toMatch(/\.viewerPicture \{\s*position: absolute;\s*inset: 0;/);
    expect(arrow).toMatch(/position: absolute;/);
    expect(arrow).toMatch(/bottom: /);
  });

  it("makes both arrows round and sits them together at the right", () => {
    expect(arrow).toMatch(/border-radius: 50%;/);
    expect(arrow).toMatch(/--arrow-size: calc\(var\(--lv-control-height\) \+ var\(--lv-gap-s\)\);/);
    expect(arrow).toMatch(/width: var\(--arrow-size\);/);
    expect(arrow).toMatch(/height: var\(--arrow-size\);/);
    expect(/\.next \{([^}]*)\}/.exec(css)?.[1]).toMatch(/right: var\(--lv-gap-m\);/);
    expect(/\.prev \{([^}]*)\}/.exec(css)?.[1]).toMatch(/right: calc\(.*var\(--arrow-size\)\);/);
  });

  it("hides the enlarged picture only while it has no file, given either way", () => {
    const hidden = /\n(\.viewer img:not[^{]*) \{\s*visibility: hidden;/.exec(css)?.[1] ?? "";
    const viewer = document.createElement("div");
    viewer.className = "viewer";
    viewer.innerHTML =
      '<img alt="none"><img alt="src" src="/a.jpg"><img alt="set" srcset="/a.jpg 2x">';
    expect([...viewer.querySelectorAll(hidden)]).toEqual([viewer.firstElementChild]);
  });

  it("keeps the spinner for a larger picture small, in a corner, out of the pointer's way", () => {
    const corner = /\n\.loadingLarger \{([^}]*)\}/.exec(css)?.[1] ?? "";
    for (const rule of ["position: absolute;", "bottom: ", "left: ", "pointer-events: none;"]) {
      expect(corner).toContain(rule);
    }
  });

  it("stops that spinner turning for reduced motion, whichever stylesheet comes last", () => {
    const spinnerCss = readFileSync(join(import.meta.dirname, "Spinner.module.css"), "utf8");
    const reduced = [
      ...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{((?:[^{}]|\{[^{}]*\})*)\}/g),
    ].map(([, rules]) => rules ?? "");
    const style = document.createElement("style");
    const corner = document.createElement("span");
    corner.className = "loadingLarger";
    corner.innerHTML = renderToStaticMarkup(createElement(Spinner));
    const spinner = corner.firstElementChild ?? corner;
    spinner.className = "spinner";
    document.body.append(style, corner);
    const animation = () => getComputedStyle(spinner).animation;
    try {
      style.textContent = spinnerCss;
      expect(animation()).toContain("spin");
      style.textContent = [...reduced, spinnerCss].join("\n");
      expect(animation()).toContain("breathe");
      style.textContent = [spinnerCss, ...reduced].join("\n");
      expect(animation()).toContain("breathe");
    } finally {
      style.remove();
      corner.remove();
    }
  });

  it("in Firefox, which shows a picture's text while it loads, shows it only after what a failed one alone has", () => {
    const firefox = /@supports \(-moz-appearance: none\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    expect(firefox).toMatch(/\.enlarge img,\s*\.viewer img \{\s*color: transparent;\s*\}/);
    const failed = /\.enlarge img::after,\s*\.viewer img::after \{([^}]*)\}/.exec(firefox)?.[1];
    expect(failed).toContain("content: attr(alt);");
    expect(failed).toContain('content: attr(alt) / "";');
    expect(failed).toContain("color: var(--lv-ink);");
    expect(failed).toContain("position: absolute;");
    expect(failed).toContain("inset: 0;");
  });

  it("places that text by the picture itself, fitted or zoomed", () => {
    expect(pictures).toContain("position: absolute;");
    const zoomed = /\.viewerPicture\[data-full="true"\] img \{([^}]*)\}/.exec(css)?.[1];
    expect(zoomed).toContain("position: relative;");
  });
});
