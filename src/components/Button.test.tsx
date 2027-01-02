import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button.js";
import tooltipStyles from "./Tooltip.module.css";

describe("Button", () => {
  it("is a plain button that doesn't submit forms", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("can still be a submit button", () => {
    render(<Button type="submit">Send</Button>);
    expect(screen.getByRole("button", { name: "Send" })).toHaveAttribute("type", "submit");
  });

  it("doesn't fire when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled disabledReason="Nothing to save" onClick={onClick}>
        Save
      </Button>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("becomes a link opening in a new tab when given href", () => {
    render(
      <Button href="https://example.com/" aria-label="Open example" variant="primary">
        Go
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open example" });
    expect(link).toHaveAttribute("href", "https://example.com/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
  });

  it("opens a link on this site in the same tab", () => {
    render(<Button href="/lenses">Lenses</Button>);
    const link = screen.getByRole("link", { name: "Lenses" });
    expect(link).toHaveAttribute("href", "/lenses");
    expect(link).not.toHaveAttribute("target");
  });

  it("passes link props through", () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(
      <Button href="/lenses" id="lenses" data-section="nav" target="_self" onClick={onClick}>
        Lenses
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Lenses" });
    expect(link).toHaveAttribute("id", "lenses");
    expect(link).toHaveAttribute("data-section", "nav");
    expect(link).toHaveAttribute("target", "_self");
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("makes a disabled link go nowhere", () => {
    const onClick = vi.fn();
    render(
      <Button href="/lenses" disabled disabledReason="Admins only" onClick={onClick}>
        Lenses
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Lenses" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).not.toHaveAttribute("href");
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("gives each variant a different look", () => {
    render(
      <>
        <Button>normal</Button>
        <Button variant="primary">primary</Button>
        <Button variant="link">link</Button>
        <Button variant="icon" label="Close">
          ×
        </Button>
      </>,
    );
    const classes = screen.getAllByRole("button").map((button) => button.className);
    expect(new Set(classes).size).toBe(4);
  });

  it("gives a link-kind link the same look as a link-kind button", () => {
    render(
      <>
        <Button variant="link">Hold</Button>
        <Button variant="link" href="/raw/1">
          View raw
        </Button>
      </>,
    );
    expect(screen.getByRole("link", { name: "View raw" }).className).toBe(
      screen.getByRole("button", { name: "Hold" }).className,
    );
  });

  it("names an icon button by its label and shows the label as a tooltip", async () => {
    render(
      <Button variant="icon" label="Copy link">
        <svg aria-hidden="true" />
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Copy link" });
    expect(button).not.toHaveAccessibleDescription();
    const tip = screen.getByText("Copy link");
    expect(tip).not.toBeVisible();
    await userEvent.hover(button);
    expect(tip).toBeVisible();
  });

  it("shows the tooltip on keyboard focus", async () => {
    render(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    await userEvent.tab();
    expect(screen.getByText("Close")).toBeVisible();
    await userEvent.tab();
    expect(screen.getByText("Close")).not.toBeVisible();
  });

  it("keeps a disabled button with a reason focusable and describes it by the reason", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled disabledReason="Sign in first" onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAccessibleDescription("Sign in first");
    await userEvent.tab();
    expect(button).toHaveFocus();
    await userEvent.click(button);
    await userEvent.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("doesn't submit a form when disabled with a reason", async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" disabled disabledReason="Fill in a name">
          Send
        </Button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("describes a disabled icon button by its reason and keeps its label as the name", () => {
    render(
      <Button variant="icon" label="Next" disabled disabledReason="Last picture">
        ›
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Next" })).toHaveAccessibleDescription(
      "Last picture",
    );
  });

  it("keeps an existing description alongside the reason", () => {
    render(
      <>
        <p id="hint">Saves the draft</p>
        <Button aria-describedby="hint" disabled disabledReason="No changes">
          Save
        </Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveAccessibleDescription(
      "Saves the draft No changes",
    );
  });

  it("lets a disabled link with a reason take focus", async () => {
    render(
      <Button href="/stores/new" disabled disabledReason="Admins only">
        Add store
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Add store" });
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAccessibleDescription("Admins only");
    await userEvent.tab();
    expect(link).toHaveFocus();
  });

  it("ignores the reason when the button isn't disabled", () => {
    render(<Button disabledReason="Sign in first">Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).not.toHaveAccessibleDescription();
    expect(screen.queryByText("Sign in first")).not.toBeInTheDocument();
  });

  it("hides the tooltip on Escape until the pointer leaves", async () => {
    render(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Close" });
    const tip = screen.getByText("Close");
    await userEvent.hover(button);
    await userEvent.keyboard("{Escape}");
    expect(tip).not.toBeVisible();
    await userEvent.unhover(button);
    await userEvent.hover(button);
    expect(tip).toBeVisible();
  });

  it("keeps a class name passed in", () => {
    render(<Button className="extra">Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("extra");
  });

  it("renders a disabled button with a reason natively disabled on the server, with the reason as text", () => {
    const html = renderToString(
      <form>
        <Button type="submit" disabled disabledReason="Fill in a name">
          Send
        </Button>
      </form>,
    );
    const page = document.createElement("div");
    page.innerHTML = html;
    const button = page.querySelector("button");
    expect(button).toHaveAttribute("disabled");
    expect(button).not.toHaveAttribute("aria-disabled");
    expect(page.querySelector("[popover]")).toBeNull();
    const reason = page.querySelector(`.${tooltipStyles.reason ?? "missing"}`);
    expect(reason).toHaveTextContent("Fill in a name");
  });

  it("switches from native disabled to aria-disabled once hydrated", async () => {
    const element = (
      <Button type="submit" disabled disabledReason="Fill in a name">
        Send
      </Button>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.append(container);
    expect(container.querySelector("button")).toBeDisabled();
    const root = await act(() => hydrateRoot(container, element));
    const button = screen.getByRole("button", { name: "Send" });
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  const kinds: [string, { variant: "normal" } | { variant: "icon"; label: string }][] = [
    ["a button", { variant: "normal" }],
    ["an icon button", { variant: "icon", label: "Save" }],
  ];

  it.each(kinds)("keeps focus on %s when disabled flips", (_, kind) => {
    const { rerender } = render(
      <Button {...kind} disabledReason="Nothing to save">
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    act(() => {
      button.focus();
    });
    rerender(
      <Button {...kind} disabled disabledReason="Nothing to save">
        Save
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Save" })).toBe(button);
    expect(button).toHaveFocus();
    rerender(
      <Button {...kind} disabledReason="Nothing to save">
        Save
      </Button>,
    );
    expect(button).toHaveFocus();
  });

  it("keeps focus on a link when disabled flips", () => {
    const { rerender } = render(
      <Button href="/stores/new" disabledReason="Admins only">
        Add store
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Add store" });
    act(() => {
      link.focus();
    });
    rerender(
      <Button href="/stores/new" disabled disabledReason="Admins only">
        Add store
      </Button>,
    );
    expect(screen.getByRole("link", { name: "Add store" })).toBe(link);
    expect(link).toHaveFocus();
  });

  it.each([
    ["a plain button", {}],
    ["an icon button", { variant: "icon", label: "Close" }],
    ["a disabled button", { disabled: true, disabledReason: "Nothing to close" }],
  ] as const)("puts the class name on the control of %s", (_, props) => {
    render(
      <Button {...props} className="extra">
        Close
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Close" });
    expect(button).toHaveClass("extra");
    expect(button.parentElement).not.toHaveClass("extra");
  });

  it("keeps the same button and focus when the reason comes and goes with disabled", () => {
    const { rerender } = render(<Button className="extra">Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    act(() => {
      button.focus();
    });
    rerender(
      <Button className="extra" disabled disabledReason="Saving">
        Save
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Save" })).toBe(button);
    expect(button).toHaveFocus();
    expect(button).toHaveClass("extra");
    rerender(<Button className="extra">Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toBe(button);
    expect(button).toHaveFocus();
  });

  it("places the tooltip by the control, since its wrapper has no box", async () => {
    render(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Close" });
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 100, y: 200, width: 40, height: 40 }),
    );
    await userEvent.hover(button);
    expect(screen.getByText("Close").parentElement).toHaveStyle({ top: "246px" });
  });

  it("places the tooltip again when its text changes", async () => {
    const { rerender } = render(
      <Button variant="icon" label="Copy">
        ×
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Copy" });
    const rect = vi.spyOn(button, "getBoundingClientRect");
    rect.mockReturnValue(DOMRect.fromRect({ x: 100, y: 200, width: 40, height: 40 }));
    await userEvent.hover(button);
    rect.mockReturnValue(DOMRect.fromRect({ x: 100, y: 300, width: 40, height: 40 }));
    rerender(
      <Button variant="icon" label="Copied">
        ×
      </Button>,
    );
    expect(screen.getByText("Copied").parentElement).toHaveStyle({ top: "346px" });
  });

  it("wraps the control in an element with no box, so a link button flows in a paragraph", () => {
    const css = readFileSync(join(import.meta.dirname, "Tooltip.module.css"), "utf8");
    expect(/\.wrap \{([^}]*)\}/.exec(css)?.[1]?.trim()).toBe("display: contents;");
  });

  it("puts the tooltip in the top layer once mounted", () => {
    render(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    expect(screen.getByText("Close").parentElement).toHaveAttribute("popover", "manual");
  });

  it("shows the tooltip for a mouse but not for a touch", () => {
    render(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Close" });
    const tip = screen.getByText("Close");
    fireEvent.pointerOver(button, { pointerType: "touch" });
    expect(tip).not.toBeVisible();
    fireEvent.pointerOut(button, { pointerType: "touch" });
    fireEvent.pointerOver(button, { pointerType: "mouse" });
    expect(tip).toBeVisible();
  });

  it.each(["touch", "pen"])(
    "shows a disabled button's reason on a %s tap until an outside tap, blur or Escape",
    async (pointerType) => {
      render(
        <>
          <Button disabled disabledReason="Sign in first">
            Save
          </Button>
          <p>Elsewhere</p>
        </>,
      );
      const button = screen.getByRole("button", { name: "Save" });
      const tip = screen.getByText("Sign in first", { selector: "[aria-hidden]" });
      const tap = () => {
        fireEvent.pointerDown(button, { pointerType });
      };
      tap();
      expect(tip).toBeVisible();
      fireEvent.pointerDown(screen.getByText("Elsewhere"), { pointerType });
      expect(tip).not.toBeVisible();
      tap();
      act(() => {
        button.focus();
        button.blur();
      });
      expect(tip).not.toBeVisible();
      tap();
      await userEvent.keyboard("{Escape}");
      expect(tip).not.toBeVisible();
    },
  );

  it("doesn't show an enabled button's tooltip on a tap", () => {
    render(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    fireEvent.pointerDown(screen.getByRole("button", { name: "Close" }), { pointerType: "touch" });
    expect(screen.getByText("Close")).not.toBeVisible();
  });

  it("shows the tooltip on any focus where :focus-visible isn't supported", async () => {
    const supports = vi.spyOn(CSS, "supports").mockReturnValue(false);
    render(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByText("Close")).toBeVisible();
    supports.mockRestore();
  });

  it("lets Escape that hides a tooltip reach the page, so a dialog around it closes", async () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
    document.addEventListener("keydown", onKeyDown);
    render(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Close" });
    const tip = screen.getByText("Close");
    await userEvent.hover(button);
    await userEvent.keyboard("{Escape}");
    expect(tip).not.toBeVisible();
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(onKeyDown).toHaveReturnedWith(false);
    document.removeEventListener("keydown", onKeyDown);
  });

  it("throws on an empty reason", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() =>
      render(
        <Button disabled disabledReason="">
          Save
        </Button>,
      ),
    ).toThrow(/disabledReason is an empty string/);
    vi.restoreAllMocks();
  });

  it("leaves out an empty reason in production rather than showing an empty tip", () => {
    vi.stubEnv("NODE_ENV", "production");
    render(
      <Button disabled disabledReason="">
        Save
      </Button>,
    );
    vi.unstubAllEnvs();
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute("aria-describedby");
    expect(button.parentElement?.querySelector("[popover]")).toBeNull();
  });

  it("requires a reason whenever a button is disabled", () => {
    // @ts-expect-error a disabled button must say why
    const missing = <Button disabled>Save</Button>;
    const missingLink = (
      // @ts-expect-error a disabled link must say why
      <Button href="/x" disabled>
        Go
      </Button>
    );
    expect([missing, missingLink]).toHaveLength(2);
  });

  it("puts the reason in the server HTML as hidden text that describes the button", () => {
    const html = renderToString(
      <Button disabled disabledReason="Sign in first">
        Save
      </Button>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    const reason = container.querySelector("[id]");
    expect(reason).toHaveTextContent("Sign in first");
    expect(container.querySelector("button")).toHaveAttribute("aria-describedby", reason?.id);
    expect(reason?.className).toContain("reason");
  });

  it("puts an icon button's label in the server HTML", () => {
    const html = renderToString(
      <Button variant="icon" label="Close">
        ×
      </Button>,
    );
    expect(html).toContain('aria-label="Close"');
    expect(html).toContain(">Close<");
  });

  it("shows the reason beside the button when scripting is off", () => {
    const css = readFileSync(join(import.meta.dirname, "Tooltip.module.css"), "utf8");
    expect(css).toMatch(/@media \(scripting: none\)\s*\{\s*\.reason \{[^}]*position: static/);
  });
});
