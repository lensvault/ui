import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Facts } from "./Facts.js";

describe("Facts", () => {
  it("lists each name with its value as a term and its definition", () => {
    render(
      <Facts
        facts={[
          { name: "Mount", value: "Canon RF" },
          { name: "Released", value: <time dateTime="2021">2021</time> },
        ]}
      />,
    );
    const terms = screen.getAllByRole("term");
    const definitions = screen.getAllByRole("definition");
    expect(terms.map((term) => term.textContent)).toEqual(["Mount", "Released"]);
    expect(definitions.map((definition) => definition.textContent)).toEqual(["Canon RF", "2021"]);
    expect(screen.getByText("2021").tagName).toBe("TIME");
  });

  it("keeps a hidden fact in the page but out of sight", () => {
    render(
      <Facts
        facts={[
          { name: "Weight", value: "615 g" },
          { name: "Part number", value: "4549292", hidden: true },
        ]}
      />,
    );
    expect(screen.getByText("615 g")).toBeVisible();
    expect(screen.getByText("Part number")).not.toBeVisible();
    expect(screen.getByText("4549292")).not.toBeVisible();
    expect(screen.getByText("Part number").parentElement).toHaveStyle({ display: "none" });
  });

  it("lets a name wider than its column break rather than cover the value", () => {
    render(<Facts facts={[{ name: "Objektivbajonettanschluss", value: "Canon RF" }]} />);
    expect(getComputedStyle(screen.getByRole("term")).overflowWrap).toBe("anywhere");
  });

  it("lists facts that share a name without a key clash", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <Facts
        facts={[
          { name: "Price", value: "A$1,299" },
          { name: "Price", value: "A$1,349" },
        ]}
      />,
    );
    expect(screen.getAllByRole("term")).toHaveLength(2);
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
