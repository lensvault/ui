import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { placePanel, Popover } from "./Popover.js";

describe("Popover", () => {
  it("opens and closes from its button", async () => {
    render(<Popover label="Details">Panel text</Popover>);
    const button = screen.getByRole("button", { name: "Details" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog")).toHaveTextContent("Panel text");
    await userEvent.click(button);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    render(<Popover label="Details">Panel text</Popover>);
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is named by its button", async () => {
    render(<Popover label="Details">Panel text</Popover>);
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Details");
  });

  it("keeps Escape to itself while open, so a dialog around it stays, and gives the focus back", async () => {
    const outside = vi.fn();
    render(
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- stands in for a dialog that listens for Escape
      <div
        onKeyDown={(event) => {
          outside(event.key);
        }}
      >
        <Popover label="Details">
          <a href="/more">More</a>
        </Popover>
      </div>,
    );
    const button = screen.getByRole("button", { name: "Details" });
    await userEvent.click(button);
    screen.getByRole("link", { name: "More" }).focus();
    const escape = createEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    fireEvent(document.activeElement ?? document.body, escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(outside).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(outside).toHaveBeenCalledExactlyOnceWith("Escape");
  });

  it("leaves an Escape pressed in something else on the page alone", () => {
    render(
      <>
        <Popover label="Details">Panel text</Popover>
        <input type="search" />
      </>,
    );
    const search = screen.getByRole("searchbox");
    search.focus();
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    const escape = createEvent.keyDown(search, { key: "Escape" });
    fireEvent(search, escape);
    expect(escape.defaultPrevented).toBe(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(search).toHaveFocus();
  });

  it("gives the focus to its button on Escape after a click on the panel's text took it away", async () => {
    render(<Popover label="Details">Panel text</Popover>);
    const button = screen.getByRole("button", { name: "Details" });
    await userEvent.click(button);
    await userEvent.click(screen.getByText("Panel text"));
    expect(document.body).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("closes when the focus moves to something beside it, and leaves the focus there", async () => {
    render(
      <>
        <Popover label="Details">
          <a href="/more">More</a>
        </Popover>
        <a href="/next">Next</a>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "More" })).toHaveFocus();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next" })).toHaveFocus();
  });

  it("stays open when a press on its text focuses what is around it, such as a table's row", async () => {
    render(
      <div role="group" tabIndex={-1}>
        <Popover label="Details">Panel text</Popover>
      </div>,
    );
    const button = screen.getByRole("button", { name: "Details" });
    await userEvent.click(button);
    await userEvent.click(screen.getByText("Panel text"));
    expect(screen.getByRole("group")).toHaveFocus();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("doesn't scroll the page back to its button on Escape", async () => {
    render(<Popover label="Details">Panel text</Popover>);
    const button = screen.getByRole("button", { name: "Details" });
    await userEvent.click(button);
    const focus = vi.spyOn(button, "focus");
    await userEvent.keyboard("{Escape}");
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it("stays open on an Escape that cancels text being composed", async () => {
    render(
      <Popover label="Details">
        <input />
      </Popover>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape", isComposing: true });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes on a click outside, but not inside", async () => {
    render(
      <>
        <Popover label="Details">Panel text</Popover>
        <p>Elsewhere</p>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    await userEvent.click(screen.getByText("Panel text"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Elsewhere"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("doesn't take on the text style of a table's heading", async () => {
    render(
      <table>
        <thead>
          <tr>
            <th
              style={{
                letterSpacing: "0.12em",
                textAlign: "center",
                textTransform: "uppercase",
                whiteSpace: "nowrap",
              }}
            >
              <Popover label="Details">Panel text</Popover>
            </th>
          </tr>
        </thead>
      </table>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByRole("dialog")).toHaveStyle({
      letterSpacing: "normal",
      textAlign: "start",
      textTransform: "none",
      whiteSpace: "normal",
    });
  });

  it("doesn't pass on the space for a page's stuck bar, as its panel isn't under one", async () => {
    render(
      <div ref={(parent) => parent?.style.setProperty("--table-heading-top", "60px")}>
        <Popover label="Details">Panel text</Popover>
      </div>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    const panel = getComputedStyle(screen.getByRole("dialog"));
    expect(panel.getPropertyValue("--table-heading-top").trim()).toBe("0");
  });
});

describe("Popover's place", () => {
  const stubLayout = (buttonLeftPx: number) => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(buttonLeftPx, 700, 100, 20),
    );
    return vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(100);
  };

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("follows its content's size, so a panel above its button stays just above it", async () => {
    let resizeContent: () => void = () => undefined;
    const observed: Element[] = [];
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resizeContent = callback;
        }
        observe = (element: Element) => observed.push(element);
        disconnect = disconnect;
      },
    );
    const panelHeight = stubLayout(40);
    render(<Popover label="Details">Panel text</Popover>);
    const button = screen.getByRole("button", { name: "Details" });
    await userEvent.click(button);
    const panel = screen.getByRole("dialog");
    expect(panel).toHaveStyle({ top: "594px" });
    expect(observed).toEqual([screen.getByText("Panel text")]);
    expect(observed).not.toContain(panel);

    panelHeight.mockReturnValue(300);
    resizeContent();
    expect(panel).toHaveStyle({ top: "394px" });
    await userEvent.click(button);
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("stays clear of a scroll bar that takes up some of the window", async () => {
    stubLayout(1000);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      window.innerWidth - 15,
    );
    render(<Popover label="Details">Panel text</Popover>);
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByRole("dialog")).toHaveStyle({
      left: `${String(window.innerWidth - 15 - 16 - 380)}px`,
    });
  });
});

describe("Popover in a browser with a top layer", () => {
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
    Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
  });

  it("shows its panel there, over anything with a z-index, once at a time in strict mode", async () => {
    const calls: string[] = [];
    const record = (name: string) =>
      function (this: HTMLElement) {
        calls.push(`${name} ${this.role ?? ""} ${this.getAttribute("popover") ?? ""}`);
      };
    Object.assign(HTMLElement.prototype, {
      showPopover: record("show"),
      hidePopover: record("hide"),
    });
    render(
      <StrictMode>
        <Popover label="Details">Panel text</Popover>
      </StrictMode>,
    );
    const button = screen.getByRole("button", { name: "Details" });
    await userEvent.click(button);
    expect(calls).toEqual(["show dialog manual", "hide dialog manual", "show dialog manual"]);
    await userEvent.click(button);
    expect(calls.at(-1)).toBe("hide dialog manual");
  });
});

describe("placePanel", () => {
  const phone = { widthPx: 390, heightPx: 780 };

  it("puts the panel just under its button while it fits there", () => {
    expect(
      placePanel({ top: 80, bottom: 100, left: 40 }, 200, { widthPx: 1200, heightPx: 800 }),
    ).toEqual({ topPx: 106, leftPx: 40, maxHeightPx: 678 });
  });

  it("puts it just above when only that has room", () => {
    expect(placePanel({ top: 700, bottom: 720, left: 40 }, 200, phone)).toMatchObject({
      topPx: 700 - 6 - 200,
      maxHeightPx: 678,
    });
  });

  it("keeps a panel too tall for either side in the window, on the roomier one", () => {
    expect(placePanel({ top: 500, bottom: 520, left: 40 }, 2000, phone)).toMatchObject({
      topPx: 16,
      maxHeightPx: 478,
    });
    expect(placePanel({ top: 200, bottom: 220, left: 40 }, 2000, phone)).toMatchObject({
      topPx: 226,
      maxHeightPx: 780 - 16 - 226,
    });
  });

  it("keeps the panel inside the window's right edge, and its left margin on a phone", () => {
    const leftAt = (left: number, widthPx: number) =>
      placePanel({ top: 80, bottom: 100, left }, 200, { widthPx, heightPx: 800 }).leftPx;
    expect(leftAt(1000, 1200)).toBe(1200 - 16 - 380);
    expect(leftAt(4, 360)).toBe(16);
  });
});
