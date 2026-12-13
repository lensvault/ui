import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SegmentedControl } from "./SegmentedControl.js";

const mounts = [
  { value: "all", label: "All" },
  { value: "rf", label: "Canon RF" },
  { value: "z", label: "Nikon Z" },
] as const;

type Mount = (typeof mounts)[number]["value"];

function Mounts({ onChange }: { onChange: (mount: Mount) => void }) {
  const [mount, setMount] = useState<Mount>("all");
  return (
    <SegmentedControl
      label="Mount"
      options={mounts}
      value={mount}
      onChange={(next) => {
        setMount(next);
        onChange(next);
      }}
    />
  );
}

describe("SegmentedControl", () => {
  it("is a named group of radio buttons with the value checked", () => {
    render(<SegmentedControl label="Mount" options={mounts} value="rf" onChange={vi.fn()} />);
    expect(screen.getByRole("radiogroup", { name: "Mount" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Canon RF" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "All" })).not.toBeChecked();
  });

  it("reports the option clicked", async () => {
    const onChange = vi.fn();
    render(<Mounts onChange={onChange} />);
    await userEvent.click(screen.getByText("Nikon Z"));
    expect(onChange).toHaveBeenCalledWith("z");
    expect(screen.getByRole("radio", { name: "Nikon Z" })).toBeChecked();
  });

  it("moves the choice with the arrow keys", async () => {
    const onChange = vi.fn();
    render(<Mounts onChange={onChange} />);
    await userEvent.tab();
    expect(screen.getByRole("radio", { name: "All" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("rf");
    expect(screen.getByRole("radio", { name: "Canon RF" })).toBeChecked();
  });

  it("submits its value under the given name", () => {
    render(
      <form aria-label="Filters">
        <SegmentedControl
          label="Mount"
          name="mount"
          options={mounts}
          value="z"
          onChange={vi.fn()}
        />
      </form>,
    );
    const form = screen.getByRole("form", { name: "Filters" });
    expect(form instanceof HTMLFormElement && new FormData(form).get("mount")).toBe("z");
  });

  it("keeps two controls on one page apart", () => {
    render(
      <>
        <SegmentedControl label="Mount" options={mounts} value="all" onChange={vi.fn()} />
        <SegmentedControl label="Again" options={mounts} value="z" onChange={vi.fn()} />
      </>,
    );
    expect(screen.getAllByRole("radio", { checked: true })).toHaveLength(2);
  });
});
