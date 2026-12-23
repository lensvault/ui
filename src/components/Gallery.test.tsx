import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Gallery, type GalleryPicture } from "./Gallery.js";

const pictures: readonly GalleryPicture[] = [
  { src: "/front.jpg", alt: "Front", caption: "The front, with the hood on" },
  { src: "/side.jpg", srcSet: "/side-800.jpg 800w, /side-2000.jpg 2000w", alt: "Side" },
  { src: "/mount.jpg", alt: "Mount", caption: <em>The mount</em> },
];

const showModal = vi.fn(function showModal(this: HTMLDialogElement) {
  this.setAttribute("open", "");
});
const close = vi.fn(function close(this: HTMLDialogElement) {
  this.removeAttribute("open");
});

function stubDialog() {
  HTMLDialogElement.prototype.showModal = showModal;
  HTMLDialogElement.prototype.close = close;
}

function unstubDialog() {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
}

const galleryPicture = () =>
  within(screen.getByRole("button", { name: /^Enlarge/ })).getByRole("img");
const dialog = () => screen.getByRole("dialog", { hidden: true });
const enlarge = () => screen.getByRole("button", { name: /^Enlarge/ });
const arrow = (name: "Previous picture" | "Next picture") =>
  within(enlarge().parentElement ?? document.body).getByLabelText(name);

describe("Gallery", () => {
  beforeEach(stubDialog);
  afterEach(() => {
    unstubDialog();
    showModal.mockClear();
    close.mockClear();
  });

  it("puts previous before next, as two buttons side by side", () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    const buttons = within(enlarge().parentElement ?? document.body).getAllByRole("button", {
      name: /(Previous|Next) picture/,
    });
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Previous picture",
      "Next picture",
    ]);
  });

  it("shows one picture at a time and steps through them without wrapping round", async () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    const previous = arrow("Previous picture");
    const next = arrow("Next picture");
    expect(screen.getByRole("figure", { name: "Lens photos" })).toBeInTheDocument();
    expect(galleryPicture()).toHaveAttribute("alt", "Front");
    expect(previous).toBeDisabled();
    expect(screen.getByText("1 / 3")).toBeInTheDocument();

    await userEvent.click(next);
    expect(galleryPicture()).toHaveAttribute("alt", "Side");
    expect(galleryPicture()).toHaveAttribute("srcset", pictures[1]?.srcSet);
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    await userEvent.click(next);
    expect(galleryPicture()).toHaveAttribute("alt", "Mount");
    expect(next).toBeDisabled();
    expect(previous).toBeEnabled();
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
  });

  it("moves focus to the other arrow when the focused one is disabled at an end", async () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    arrow("Next picture").focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(galleryPicture()).toHaveAttribute("alt", "Mount");
    expect(arrow("Previous picture")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(arrow("Previous picture")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(arrow("Next picture")).toHaveFocus();
  });

  it("keeps showing the same picture when the list changes, and the first once it's gone", async () => {
    const { rerender } = render(<Gallery pictures={pictures} label="Lens photos" />);
    await userEvent.click(arrow("Next picture"));
    rerender(<Gallery pictures={pictures.toReversed()} label="Lens photos" />);
    expect(galleryPicture()).toHaveAttribute("alt", "Side");
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    rerender(
      <Gallery
        pictures={[pictures[2], pictures[0]].filter((each) => each !== undefined)}
        label="Lens photos"
      />,
    );
    expect(galleryPicture()).toHaveAttribute("alt", "Mount");
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
  });

  it("keeps every caption in place, hidden from assistive technology unless shown", async () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    const front = screen.getByText("The front, with the hood on");
    const mount = screen.getByText("The mount").parentElement;
    expect(front).toHaveAttribute("aria-hidden", "false");
    expect(mount).toHaveAttribute("aria-hidden", "true");

    await userEvent.click(arrow("Next picture"));
    await userEvent.click(arrow("Next picture"));
    expect(front).toHaveAttribute("aria-hidden", "true");
    expect(mount).toHaveAttribute("aria-hidden", "false");
  });

  it("hides the arrows and the count for a single picture", () => {
    render(<Gallery pictures={pictures.slice(0, 1)} label="Lens photos" />);
    expect(screen.queryAllByLabelText(/(Previous|Next) picture/)).toEqual([]);
    expect(screen.queryByText("1 / 1")).toBeNull();
    expect(screen.getByText("The front, with the hood on")).toBeInTheDocument();
  });

  it("takes optional props that may be undefined, as CSS-module classes are", () => {
    const moduleClass: string | undefined = undefined;
    const unknownWidth: number | undefined = undefined;
    render(
      <Gallery
        pictures={[{ src: "/front.jpg", alt: "Front", width: unknownWidth, caption: undefined }]}
        label="Lens photos"
        aspectRatio={undefined}
        className={moduleClass}
      />,
    );
    expect(enlarge().parentElement).toHaveStyle({ aspectRatio: "4 / 3" });
  });

  it("frames pictures at 4 / 3 unless given another shape", () => {
    const { rerender } = render(<Gallery pictures={pictures} label="Lens photos" />);
    const stage = () => enlarge().parentElement;
    expect(stage()).toHaveStyle({ aspectRatio: "4 / 3" });
    rerender(<Gallery pictures={pictures} label="Lens photos" aspectRatio="16 / 9" />);
    expect(stage()).toHaveStyle({ aspectRatio: "16 / 9" });
  });

  it("shows a spinner until the picture loads, and stops it if the picture fails", async () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    expect(within(enlarge()).getByRole("status", { name: "Loading picture" })).toBeInTheDocument();
    fireEvent.load(galleryPicture());
    expect(within(enlarge()).queryByRole("status")).toBeNull();

    await userEvent.click(arrow("Next picture"));
    expect(within(enlarge()).getByRole("status")).toBeInTheDocument();
    fireEvent.error(galleryPicture());
    expect(within(enlarge()).queryByRole("status")).toBeNull();
  });

  it("closes with ×, with a click outside the picture, and with Escape", async () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);

    await userEvent.click(enlarge());
    await userEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(dialog()).not.toHaveAttribute("open");
    });

    await userEvent.click(enlarge());
    await userEvent.click(dialog());
    await waitFor(() => {
      expect(dialog()).not.toHaveAttribute("open");
    });

    await userEvent.click(enlarge());
    within(dialog()).getByRole("button", { name: "Close" }).focus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => {
      expect(dialog()).not.toHaveAttribute("open");
    });
    expect(close).toHaveBeenCalledTimes(3);
  });

  it("gives focus back to the enlarge button on closing", async () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    await userEvent.click(enlarge());
    within(dialog()).getByRole("button", { name: "Close" }).focus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => {
      expect(enlarge()).toHaveFocus();
    });
  });

  it("zooms a picture and fits it again on a click, a step or the browser closing", async () => {
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(4000);
    vi.spyOn(HTMLImageElement.prototype, "currentSrc", "get").mockImplementation(
      function currentSrc(this: HTMLImageElement) {
        return this.src;
      },
    );
    try {
      render(<Gallery pictures={pictures} label="Lens photos" />);
      fireEvent.load(galleryPicture());
      await userEvent.click(enlarge());
      const big = () => within(dialog()).getByRole("img", { hidden: true });
      const area = () => big().parentElement;
      await userEvent.click(big());
      expect(area()).toHaveAttribute("data-full", "true");
      await userEvent.click(big());
      expect(area()).toHaveAttribute("data-full", "false");

      await userEvent.click(big());
      await userEvent.keyboard("{ArrowRight}");
      expect(area()).toHaveAttribute("data-full", "false");
      await userEvent.keyboard("{ArrowLeft}");

      await userEvent.click(big());
      expect(area()).toHaveAttribute("data-full", "true");
      dialog().removeAttribute("open");
      fireEvent(dialog(), new Event("close"));
      expect(area()).toHaveAttribute("data-full", "false");
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("closes when the browser cancels the dialog, as the back gesture does", async () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    await userEvent.click(enlarge());
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog(), cancel);
    expect(cancel.defaultPrevented).toBe(true);
    await waitFor(() => {
      expect(dialog()).not.toHaveAttribute("open");
    });
  });

  it("steps with the arrow keys inside the enlarged view, stopping at the ends", async () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    await userEvent.click(enlarge());
    within(dialog()).getByRole("button", { name: "Close" }).focus();

    await userEvent.keyboard("{ArrowLeft}");
    expect(dialog()).toHaveAccessibleName("Front");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(dialog()).toHaveAccessibleName("Mount");
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    await userEvent.keyboard("{ArrowLeft}");
    expect(dialog()).toHaveAccessibleName("Side");
    expect(galleryPicture()).toHaveAttribute("alt", "Side");
  });

  it("ignores the arrows and the picture while it is closing", async () => {
    class PendingAnimation extends EventTarget {
      finished = new Promise<Animation>(() => undefined);
      cancel() {
        return undefined;
      }
    }
    Object.defineProperty(Element.prototype, "animate", {
      configurable: true,
      writable: true,
      value: () => new PendingAnimation(),
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 400, height: 300 }),
    );
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    try {
      render(<Gallery pictures={pictures} label="Lens photos" />);
      await userEvent.click(enlarge());
      fireEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
      fireEvent.click(within(dialog()).getByLabelText("Next picture"));
      expect(galleryPicture()).toHaveAttribute("alt", "Front");
    } finally {
      vi.restoreAllMocks();
      Reflect.deleteProperty(Element.prototype, "animate");
      vi.unstubAllGlobals();
    }
  });

  it("opens and closes in a browser without showModal or animate", async () => {
    unstubDialog();
    render(<Gallery pictures={pictures} label="Lens photos" />);
    await userEvent.click(enlarge());
    expect(dialog()).toHaveAttribute("open");
    await userEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(dialog()).not.toHaveAttribute("open");
    });
  });

  it("still opens and closes when animate throws", async () => {
    const animate = vi.fn(() => {
      throw new Error("Can't animate this");
    });
    Element.prototype.animate = animate;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 400, height: 300 }),
    );
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    try {
      render(<Gallery pictures={pictures} label="Lens photos" />);
      await userEvent.click(enlarge());
      expect(animate).toHaveBeenCalled();
      expect(dialog()).toHaveAttribute("open");
      await userEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
      await waitFor(() => {
        expect(dialog()).not.toHaveAttribute("open");
      });
    } finally {
      vi.restoreAllMocks();
      Reflect.deleteProperty(Element.prototype, "animate");
      vi.unstubAllGlobals();
    }
  });

  it("keeps a disabled arrow in the page, disabled", () => {
    render(<Gallery pictures={pictures} label="Lens photos" />);
    const frame = screen.getByRole("figure");
    expect(within(frame).getAllByLabelText("Previous picture")[0]).toBeDisabled();
    expect(within(frame).getAllByLabelText("Next picture")[0]).toBeEnabled();
  });

  it("doesn't fade a disabled arrow to full opacity, which would snap back to dimmed", async () => {
    const animate = vi.fn(() => {
      throw new Error("Can't animate this");
    });
    Element.prototype.animate = animate;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 400, height: 300 }),
    );
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    try {
      render(<Gallery pictures={pictures} label="Lens photos" />);
      await userEvent.click(enlarge());
      const fadedArrows = animate.mock.contexts.filter(
        (element) => element instanceof HTMLButtonElement && element.dataset.arrow !== undefined,
      );
      expect(fadedArrows).toHaveLength(1);
      expect(fadedArrows[0]).toHaveAttribute("data-arrow", "next");
    } finally {
      vi.restoreAllMocks();
      Reflect.deleteProperty(Element.prototype, "animate");
      vi.unstubAllGlobals();
    }
  });

  it("renders nothing for no pictures", () => {
    const { container } = render(<Gallery pictures={[]} label="Lens photos" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("Gallery loading the largest file", () => {
  const side: GalleryPicture = {
    src: "/side-640.jpg",
    srcSet: "/side-640.jpg 640w, /side-1600.jpg 1600w",
    alt: "Side",
  };
  const top: GalleryPicture = {
    src: "/top-640.jpg",
    srcSet: "/top-640.jpg 640w, /top-1024.jpg 1024w",
    alt: "Top",
  };
  let decodes: { url: string; finish: () => void; fail: () => void }[] = [];
  const asked = () => decodes.map(({ url }) => url);

  beforeEach(() => {
    stubDialog();
    vi.useFakeTimers();
    decodes = [];
    HTMLImageElement.prototype.decode = function decode(this: HTMLImageElement) {
      const url = this.getAttribute("src") ?? "";
      return new Promise<void>((resolve, reject) => {
        decodes.push({
          url,
          finish: resolve,
          fail: () => {
            reject(new Error("Not a picture"));
          },
        });
      });
    };
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(640);
    vi.spyOn(HTMLImageElement.prototype, "currentSrc", "get").mockImplementation(
      function currentSrc(this: HTMLImageElement) {
        return new URL(this.getAttribute("src") ?? "", this.baseURI).href;
      },
    );
  });
  afterEach(() => {
    unstubDialog();
    vi.restoreAllMocks();
    vi.useRealTimers();
    Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
  });

  const big = () => within(dialog()).getByRole("img", { hidden: true });
  const larger = () =>
    within(dialog()).queryByRole("status", { name: "Loading a larger picture", hidden: true });
  const loading = () =>
    within(dialog()).queryByRole("status", { name: "Loading picture", hidden: true });
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const settle = async (at: number, how: "finish" | "fail") => {
    decodes[at]?.[how]();
    await wait(0);
  };
  const openLoaded = () => {
    render(<Gallery pictures={[side, top]} label="Photos" />);
    fireEvent.load(galleryPicture());
    fireEvent.click(enlarge());
  };

  it("asks for the largest file only once the picture is enlarged", () => {
    render(<Gallery pictures={[side, top]} label="Photos" />);
    fireEvent.load(galleryPicture());
    expect(asked()).toEqual([]);
    fireEvent.click(enlarge());
    expect(asked()).toEqual(["/side-1600.jpg"]);
  });

  it("shows the loaded file at the same size with a quiet spinner, until the largest is ready", async () => {
    openLoaded();
    expect(big()).toHaveAttribute("srcset", "/side-640.jpg 640w");
    expect(big()).toHaveAttribute("sizes", "100vw");
    expect(big()).not.toHaveAttribute("src");
    expect(loading()).toBeNull();
    await wait(300);
    expect(larger()).toBeInTheDocument();
    const shown = big();
    await settle(0, "finish");
    expect(big()).toBe(shown);
    expect(big()).toHaveAttribute("srcset", "/side-1600.jpg 1600w");
    expect(big()).toHaveAttribute("sizes", "100vw");
    expect(larger()).toBeNull();
  });

  it("never shows the spinner for a file that is there at once, nor asks for it again", async () => {
    openLoaded();
    await wait(50);
    await settle(0, "finish");
    expect(larger()).toBeNull();
    await wait(1000);
    expect(larger()).toBeNull();
    fireEvent(dialog(), new Event("close"));
    fireEvent.click(enlarge());
    expect(big()).toHaveAttribute("srcset", "/side-1600.jpg 1600w");
    expect(asked()).toHaveLength(1);
  });

  it("keeps the loaded file, without a spinner, when the largest fails, and tries again next time", async () => {
    openLoaded();
    await wait(300);
    await settle(0, "fail");
    expect(big()).toHaveAttribute("srcset", "/side-640.jpg 640w");
    expect(larger()).toBeNull();
    await wait(1000);
    expect(larger()).toBeNull();
    fireEvent(dialog(), new Event("close"));
    fireEvent.click(enlarge());
    expect(asked()).toEqual(["/side-1600.jpg", "/side-1600.jpg"]);
  });

  it("moves to the next picture mid-load without mixing the two up", async () => {
    openLoaded();
    await wait(300);
    fireEvent.click(within(dialog()).getByRole("button", { name: "Next picture" }));
    expect(larger()).toBeNull();
    expect(loading()).toBeInTheDocument();
    expect(big()).not.toHaveAttribute("src");
    expect(big()).not.toHaveAttribute("srcset");
    fireEvent.load(galleryPicture());
    expect(big()).toHaveAttribute("srcset", "/top-640.jpg 640w");
    expect(loading()).toBeNull();
    await settle(0, "finish");
    expect(big()).toHaveAttribute("srcset", "/top-640.jpg 640w");
    await wait(300);
    expect(larger()).toBeInTheDocument();
    await settle(1, "finish");
    expect(big()).toHaveAttribute("srcset", "/top-1024.jpg 1024w");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Previous picture" }));
    expect(big()).toHaveAttribute("srcset", "/side-1600.jpg 1600w");
  });

  it("stops both spinners when no file of the picture loads", async () => {
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);
    render(<Gallery pictures={[side]} label="Photos" />);
    fireEvent.error(galleryPicture());
    fireEvent.click(enlarge());
    expect(loading()).toBeInTheDocument();
    await wait(300);
    await settle(0, "fail");
    expect(loading()).toBeNull();
    expect(larger()).toBeNull();
    expect(big()).toHaveAttribute("src", "/side-640.jpg");
  });

  it("keeps the spinner when the largest file fails before the frame's has settled", async () => {
    render(<Gallery pictures={[{ ...side, src: "/unlisted.jpg" }]} label="Photos" />);
    fireEvent.click(enlarge());
    await settle(0, "fail");
    expect(loading()).toBeInTheDocument();
    expect(big()).not.toHaveAttribute("src");
    vi.spyOn(HTMLImageElement.prototype, "currentSrc", "get").mockReturnValue(
      new URL("/side-640.jpg", document.baseURI).href,
    );
    fireEvent.load(galleryPicture());
    expect(loading()).toBeNull();
    expect(big()).toHaveAttribute("srcset", "/side-640.jpg 640w");
  });

  it("closes and fits the picture when the list becomes empty while zoomed", async () => {
    const { rerender } = render(<Gallery pictures={[side]} label="Photos" />);
    fireEvent.load(galleryPicture());
    fireEvent.click(enlarge());
    fireEvent.click(big());
    expect(big().parentElement).toHaveAttribute("data-full", "true");
    rerender(<Gallery pictures={[]} label="Photos" />);
    rerender(<Gallery pictures={[side, top]} label="Photos" />);
    expect(big().parentElement).toHaveAttribute("data-full", "false");
    fireEvent.click(arrow("Next picture"));
    fireEvent.load(galleryPicture());
    await wait(0);
    expect(asked()).toEqual(["/side-1600.jpg"]);
  });

  it("fits the picture that takes the place of a zoomed one", () => {
    const { rerender } = render(<Gallery pictures={[side]} label="Photos" />);
    fireEvent.load(galleryPicture());
    fireEvent.click(enlarge());
    fireEvent.click(big());
    rerender(<Gallery pictures={[top]} label="Photos" />);
    expect(big()).toHaveAttribute("alt", "Top");
    expect(big().parentElement).toHaveAttribute("data-full", "false");
  });

  it("loads nothing more for a picture with one file, or one whose largest is in the frame", () => {
    render(<Gallery pictures={[{ src: "/only.jpg", alt: "Only" }]} label="Photos" />);
    fireEvent.load(galleryPicture());
    fireEvent.click(enlarge());
    expect(big()).toHaveAttribute("src", "/only.jpg");
    expect(big()).not.toHaveAttribute("srcset");
    expect(asked()).toEqual([]);
  });

  it("shows src, the 1x file, until a denser file is ready, asking for that only when enlarged", async () => {
    render(
      <Gallery
        pictures={[{ src: "/a.jpg", srcSet: "/a@2x.jpg 2x", alt: "Dense" }]}
        label="Photos"
      />,
    );
    fireEvent.load(galleryPicture());
    expect(big()).toHaveAttribute("src", "/a.jpg");
    expect(big()).not.toHaveAttribute("srcset");
    expect(asked()).toEqual([]);
    fireEvent.click(enlarge());
    expect(asked()).toEqual(["/a@2x.jpg"]);
    expect(big()).toHaveAttribute("src", "/a.jpg");
    await settle(0, "finish");
    expect(big()).toHaveAttribute("srcset", "/a@2x.jpg 2x");
    expect(big()).not.toHaveAttribute("src");
  });

  it("passes over a malformed address in the srcSet", () => {
    const srcSet = `https://[bad/a.jpg 320w, ${side.srcSet ?? ""}`;
    render(<Gallery pictures={[{ ...side, srcSet }]} label="Photos" />);
    fireEvent.load(galleryPicture());
    fireEvent.click(enlarge());
    expect(big()).toHaveAttribute("srcset", "/side-640.jpg 640w");
  });

  it("zooms to the largest file's own width before it has loaded", async () => {
    openLoaded();
    fireEvent.click(big());
    expect(big().getAttribute("style")).toBe("width: 1600px;");
    await wait(300);
    await settle(0, "finish");
    expect(big().getAttribute("style")).toBe("width: 1600px;");
    fireEvent.click(big());
    expect(big()).not.toHaveAttribute("style", expect.stringContaining("width"));
  });

  it("keeps the zoom cursor when the largest file arrives while zoomed", async () => {
    vi.spyOn(HTMLImageElement.prototype, "clientWidth", "get").mockImplementation(
      function clientWidth(this: HTMLImageElement) {
        return this.parentElement?.dataset.full === "true" ? 1600 : 700;
      },
    );
    openLoaded();
    fireEvent.load(big());
    expect(big().parentElement).toHaveAttribute("data-can-full", "true");
    fireEvent.click(big());
    await settle(0, "finish");
    fireEvent.load(big());
    fireEvent.click(big());
    expect(big().parentElement).toHaveAttribute("data-full", "false");
    expect(big().parentElement).toHaveAttribute("data-can-full", "true");
  });

  it("keeps the zoomed width when the largest file fails, until the next zoom", async () => {
    openLoaded();
    fireEvent.click(big());
    await settle(0, "fail");
    expect(big().getAttribute("style")).toBe("width: 1600px;");
    fireEvent.click(big());
    expect(big().parentElement).toHaveAttribute("data-full", "false");
    fireEvent.click(big());
    expect(big().getAttribute("style")).toBe("width: 640px;");
  });

  it("zooms by the screen's pixels now, not those when it opened, and never below natural width", () => {
    openLoaded();
    vi.stubGlobal("devicePixelRatio", 2);
    try {
      fireEvent.click(big());
      expect(big().getAttribute("style")).toBe("width: 800px;");
      fireEvent.click(big());
      vi.stubGlobal("devicePixelRatio", 4);
      fireEvent.click(big());
      expect(big().getAttribute("style")).toBe("width: 640px;");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("zooms by the file it shows once the largest has failed", async () => {
    vi.spyOn(HTMLImageElement.prototype, "clientWidth", "get").mockReturnValue(400);
    openLoaded();
    await settle(0, "fail");
    fireEvent.click(big());
    expect(big().getAttribute("style")).toBe("width: 640px;");
  });

  it("always zooms to at least one and a half times the size shown, however small the file", () => {
    vi.spyOn(HTMLImageElement.prototype, "clientWidth", "get").mockReturnValue(1000);
    vi.stubGlobal("devicePixelRatio", 2);
    try {
      render(<Gallery pictures={[{ src: "/only.jpg", alt: "Only" }, side]} label="Photos" />);
      fireEvent.load(galleryPicture());
      fireEvent.click(enlarge());
      fireEvent.click(big());
      expect(big().getAttribute("style")).toBe("width: 1500px;");
      fireEvent.click(big());
      fireEvent.click(within(dialog()).getByRole("button", { name: "Next picture" }));
      fireEvent.load(galleryPicture());
      expect(big().parentElement).toHaveAttribute("data-can-full", "true");
      fireEvent.click(big());
      expect(big().getAttribute("style")).toBe("width: 1500px;");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("has no zoom before any file of the picture has loaded", () => {
    render(<Gallery pictures={[side]} label="Photos" />);
    fireEvent.click(enlarge());
    expect(big().parentElement).toHaveAttribute("data-can-full", "false");
    fireEvent.click(big());
    expect(big().parentElement).toHaveAttribute("data-full", "false");
  });

  it("doesn't zoom a picture whose files all failed", async () => {
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);
    vi.spyOn(HTMLImageElement.prototype, "clientWidth", "get").mockReturnValue(200);
    render(<Gallery pictures={[side]} label="Photos" />);
    fireEvent.error(galleryPicture());
    fireEvent.click(enlarge());
    await settle(0, "fail");
    fireEvent.click(big());
    expect(big().parentElement).toHaveAttribute("data-full", "false");
  });

  it("zooms src once it has loaded when every listed file failed, and not if it fails too", async () => {
    vi.spyOn(HTMLImageElement.prototype, "clientWidth", "get").mockReturnValue(1000);
    render(<Gallery pictures={[{ ...side, src: "/plain.jpg" }]} label="Photos" />);
    fireEvent.error(galleryPicture());
    fireEvent.click(enlarge());
    await settle(0, "fail");
    expect(big()).toHaveAttribute("src", "/plain.jpg");
    const area = big().parentElement;
    fireEvent.click(big());
    expect(area).toHaveAttribute("data-full", "false");
    fireEvent.error(big());
    expect(area).toHaveAttribute("data-can-full", "false");
    fireEvent.click(big());
    expect(area).toHaveAttribute("data-full", "false");
    fireEvent.load(big());
    expect(area).toHaveAttribute("data-can-full", "true");
    fireEvent.click(big());
    expect(area).toHaveAttribute("data-full", "true");
    expect(big().getAttribute("style")).toBe("width: 1500px;");
    fireEvent.click(big());
    fireEvent.error(big());
    expect(area).toHaveAttribute("data-can-full", "false");
  });

  it("fits a zoomed picture as it starts to close", async () => {
    openLoaded();
    fireEvent.click(big());
    expect(big().parentElement).toHaveAttribute("data-full", "true");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
    expect(dialog()).toHaveAttribute("open");
    expect(big().parentElement).toHaveAttribute("data-full", "false");
    await wait(0);
    expect(dialog()).not.toHaveAttribute("open");
  });

  it.each([
    { pointerType: "mouse", does: "looks to the edge near", left: 600, top: 450 },
    { pointerType: "touch", does: "keeps the pressed point under", left: 552, top: 414 },
  ])("$does a $pointerType on zooming", ({ pointerType, left, top }) => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 400, height: 300 }),
    );
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(300);
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(1000);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(750);
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    try {
      openLoaded();
      fireEvent.pointerDown(big(), { pointerType });
      fireEvent.click(big(), { clientX: 368, clientY: 276 });
      expect(big().parentElement).toHaveProperty("scrollLeft", left);
      expect(big().parentElement).toHaveProperty("scrollTop", top);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("fits a zoomed picture again when the window's width changes, not its height alone", () => {
    const resizeTo = (size: { innerWidth?: number; innerHeight?: number }) => {
      for (const [name, px] of Object.entries(size)) vi.stubGlobal(name, px);
      fireEvent(window, new Event("resize"));
    };
    const resizeListeners = (calls: readonly (readonly unknown[])[]) =>
      calls.filter(([type]) => type === "resize").map(([, listener]) => listener);
    const added = vi.spyOn(window, "addEventListener");
    const removed = vi.spyOn(window, "removeEventListener");
    try {
      openLoaded();
      const area = big().parentElement;
      fireEvent.click(big());
      resizeTo({ innerHeight: 500 });
      expect(area).toHaveAttribute("data-full", "true");
      resizeTo({ innerWidth: 1900 });
      expect(area).toHaveAttribute("data-full", "false");
      expect(big()).not.toHaveAttribute("style", expect.stringContaining("width"));
      fireEvent.click(big());
      expect(area).toHaveAttribute("data-full", "true");
      resizeTo({ innerWidth: 500 });
      expect(area).toHaveAttribute("data-full", "false");
      expect(resizeListeners(added.mock.calls)).toHaveLength(2);
      expect(resizeListeners(removed.mock.calls)).toEqual(resizeListeners(added.mock.calls));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("fades the corner spinner with the buttons on closing, even one that starts as it closes", async () => {
    const animate = vi.fn(() => {
      throw new Error("Can't animate this");
    });
    Element.prototype.animate = animate;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 400, height: 300 }),
    );
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    try {
      openLoaded();
      await wait(300);
      const corner = larger()?.parentElement;
      animate.mockClear();
      fireEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
      expect(animate.mock.contexts).toContain(corner);
      await wait(0);
      expect(larger()).toBeNull();
      expect(corner).toBeEmptyDOMElement();
      expect(corner).toBeInTheDocument();
      expect(corner).toHaveStyle({ display: "none" });
    } finally {
      Reflect.deleteProperty(Element.prototype, "animate");
      vi.unstubAllGlobals();
    }
  });

  it("follows a new list that changes only a file's width", () => {
    const { rerender } = render(<Gallery pictures={[side]} label="Photos" />);
    fireEvent.load(galleryPicture());
    fireEvent.click(enlarge());
    const srcSet = "/side-640.jpg 700w, /side-1600.jpg 1600w";
    rerender(<Gallery pictures={[{ ...side, srcSet }]} label="Photos" />);
    fireEvent.load(galleryPicture());
    expect(big()).toHaveAttribute("srcset", "/side-640.jpg 700w");
  });
});

describe("Gallery on the server", () => {
  it("puts the first picture in the HTML, loaded eagerly", () => {
    const html = renderToString(<Gallery pictures={pictures} label="Lens photos" />);
    const firstImg = /<img[^>]*>/.exec(html)?.[0] ?? "";
    expect(firstImg).toContain('src="/front.jpg"');
    expect(firstImg).not.toContain("loading");
    expect(html).toContain("1 / 3");
    expect(html).toContain("<dialog");
    expect(html).not.toMatch(/<dialog[^>]* open/);
  });

  it("renders in a browser without the newer array methods", () => {
    const newer = ["at", "toSorted", "toReversed", "toSpliced", "with", "findLast"];
    const methods = newer.map((name) => ({
      name,
      method: Object.getOwnPropertyDescriptor(Array.prototype, name) ?? {},
    }));
    for (const name of newer) Reflect.deleteProperty(Array.prototype, name);
    try {
      expect(renderToString(<Gallery pictures={pictures} label="Lens photos" />)).toContain("<img");
    } finally {
      for (const { name, method } of methods) Object.defineProperty(Array.prototype, name, method);
    }
  });

  it("hydrates without a mismatch, and stops the spinner for a picture loaded before hydration", async () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<Gallery pictures={pictures} label="Lens photos" />);
    document.body.append(container);
    const consoleError = vi.spyOn(console, "error");
    const onRecoverableError = vi.fn();
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockImplementation(function complete(
      this: HTMLImageElement,
    ) {
      return this.getAttribute("loading") !== "lazy" && this.src.endsWith("/front.jpg");
    });
    try {
      const root = await act(() =>
        hydrateRoot(container, <Gallery pictures={pictures} label="Lens photos" />, {
          onRecoverableError,
        }),
      );
      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(consoleError).not.toHaveBeenCalled();
      expect(within(enlarge()).queryByRole("status")).toBeNull();
      expect(within(dialog()).getByRole("status", { hidden: true })).toBeInTheDocument();
      act(() => {
        root.unmount();
      });
    } finally {
      vi.restoreAllMocks();
      container.remove();
    }
  });
});
