import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Field } from "./Field.js";
import { Toggle } from "./Toggle.js";

describe("Toggle", () => {
  it("is a labelled switch that reports the new state", async () => {
    const onChange = vi.fn();
    render(
      <Toggle checked={false} onChange={onChange}>
        Show prices
      </Toggle>,
    );
    const toggle = screen.getByRole("switch", { name: "Show prices" });
    expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("can be switched off from the keyboard", async () => {
    const onChange = vi.fn();
    render(
      <Toggle checked onChange={onChange}>
        Show prices
      </Toggle>,
    );
    screen.getByRole("switch").focus();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("is named and described by the Field around it", () => {
    render(
      <Field label="Cover" hint="Shown on the front page">
        <Toggle checked={false} onChange={vi.fn()}>
          Use cover
        </Toggle>
      </Field>,
    );
    const toggle = screen.getByRole("switch");
    expect(screen.getByLabelText("Cover")).toBe(toggle);
    expect(toggle).toHaveAccessibleDescription("Shown on the front page");
  });

  it("joins its own description with the Field's", () => {
    render(
      <Field label="Cover" hint="Shown on the front page">
        <Toggle checked={false} onChange={vi.fn()} aria-describedby="extra">
          Use cover
        </Toggle>
        <p id="extra">Can be changed later</p>
      </Field>,
    );
    expect(screen.getByRole("switch")).toHaveAccessibleDescription(
      "Shown on the front page Can be changed later",
    );
  });

  it("keeps focus when it becomes disabled with a reason", async () => {
    const toggle = (saving: boolean) => (
      <Toggle checked={false} onChange={vi.fn()} disabled={saving} disabledReason="Saving">
        Show prices
      </Toggle>
    );
    const { rerender } = render(toggle(false));
    const control = screen.getByRole("switch", { name: "Show prices" });
    expect(control).not.toHaveAccessibleDescription();
    await userEvent.tab();
    expect(control).toHaveFocus();
    rerender(toggle(true));
    expect(screen.getByRole("switch", { name: "Show prices" })).toBe(control);
    expect(control).toHaveFocus();
    expect(control).toBeEnabled();
    expect(control).toHaveAttribute("aria-disabled", "true");
    rerender(toggle(false));
    expect(control).toHaveFocus();
    expect(control).not.toHaveAttribute("aria-disabled");
  });

  it.each([true, false])(
    "ignores clicks and Space while disabled with a reason, when checked is %s",
    async (checked) => {
      const onChange = vi.fn();
      render(
        <Toggle checked={checked} onChange={onChange} disabled disabledReason="Saving">
          Show prices
        </Toggle>,
      );
      const toggle = screen.getByRole<HTMLInputElement>("switch");
      await userEvent.click(toggle);
      await userEvent.click(screen.getByText("Show prices"));
      await userEvent.keyboard(" ");
      expect(toggle).toHaveFocus();
      expect(onChange).not.toHaveBeenCalled();
      expect(toggle.checked).toBe(checked);
    },
  );

  it("shows the reason when its text is tapped while it already has focus", async () => {
    render(
      <Toggle checked={false} onChange={vi.fn()} disabled disabledReason="Saving">
        Show prices
      </Toggle>,
    );
    const toggle = screen.getByRole("switch");
    const tip = screen.getByText("Saving", { selector: "[aria-hidden]" });
    await userEvent.tab();
    await userEvent.keyboard("{Escape}");
    expect(tip).not.toBeVisible();
    const onBlur = vi.fn();
    toggle.addEventListener("blur", onBlur);
    await userEvent.pointer({ keys: "[TouchA]", target: screen.getByText("Show prices") });
    expect(onBlur).not.toHaveBeenCalled();
    expect(toggle).toHaveFocus();
    expect(tip).toBeVisible();
  });

  it("says why it is disabled, in a tooltip and after the Field's description", async () => {
    render(
      <Field label="Cover" hint="Shown on the front page">
        <Toggle checked={false} onChange={vi.fn()} disabled disabledReason="Saving">
          Use cover
        </Toggle>
      </Field>,
    );
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAccessibleDescription("Shown on the front page Saving");
    const tip = screen.getByText("Saving", { selector: "[aria-hidden]" });
    expect(tip).not.toBeVisible();
    await userEvent.tab();
    expect(tip).toBeVisible();
  });

  it("stays natively disabled without a reason", () => {
    render(
      <Toggle checked={false} onChange={vi.fn()} disabled>
        Show prices
      </Toggle>,
    );
    const toggle = screen.getByRole("switch");
    expect(toggle).toBeDisabled();
    expect(toggle).not.toHaveAttribute("aria-disabled");
  });

  it("is natively disabled in the server HTML, even with a reason", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(
      <Toggle checked={false} onChange={vi.fn()} disabled disabledReason="Saving">
        Show prices
      </Toggle>,
    );
    const toggle = page.querySelector("input");
    expect(toggle).toBeDisabled();
    expect(toggle).not.toHaveAttribute("aria-disabled");
  });
});
