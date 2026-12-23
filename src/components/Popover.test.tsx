import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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
