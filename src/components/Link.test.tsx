import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Link, linkClassName, quietLinkClassName } from "./Link.js";

describe("Link", () => {
  it("opens another site in a new tab", () => {
    render(<Link href="https://example.com/">Example</Link>);
    const link = screen.getByRole("link", { name: "Example" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
  });

  it("stays in the same tab for a path on this site", () => {
    render(<Link href="/lenses">Lenses</Link>);
    const link = screen.getByRole("link", { name: "Lenses" });
    expect(link).toHaveAttribute("href", "/lenses");
    expect(link).not.toHaveAttribute("target");
  });

  it("stays in the same tab for mail and phone links", () => {
    render(
      <>
        <Link href="mailto:someone@example.com">Email</Link>
        <Link href="tel:+61200000000">Call</Link>
      </>,
    );
    expect(screen.getByRole("link", { name: "Email" })).not.toHaveAttribute("target");
    expect(screen.getByRole("link", { name: "Call" })).not.toHaveAttribute("target");
  });

  it("looks like a link in a sentence by default", () => {
    render(<Link href="/lenses">Lenses</Link>);
    const link = screen.getByRole("link", { name: "Lenses" });
    expect(link).toHaveClass(linkClassName);
    expect(link).not.toHaveClass(quietLinkClassName);
  });

  it("has a quiet look for lists, tables, breadcrumbs and menus", () => {
    render(
      <Link href="/lenses" variant="quiet" className="extra">
        Lenses
      </Link>,
    );
    const link = screen.getByRole("link", { name: "Lenses" });
    expect(link).toHaveClass(quietLinkClassName, "extra");
    expect(link).not.toHaveClass(linkClassName);
  });

  it("underlines a quiet link at rest, so it doesn't rely on colour or position", () => {
    render(
      <Link href="/lenses" variant="quiet">
        Lenses
      </Link>,
    );
    expect(getComputedStyle(screen.getByRole("link", { name: "Lenses" })).textDecoration).toMatch(
      /underline/,
    );
  });

  it("exports a quiet class name for router links, apart from the default one", () => {
    expect(quietLinkClassName).not.toBe("");
    expect(quietLinkClassName).not.toBe(linkClassName);
  });

  it("lets the caller choose the target", () => {
    render(
      <Link href="https://example.com/" target="_self">
        Example
      </Link>,
    );
    expect(screen.getByRole("link", { name: "Example" })).toHaveAttribute("target", "_self");
  });
});
