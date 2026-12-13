import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Table, type TableColumn } from "./Table.js";
import s from "./Table.module.css";

interface Lens {
  id: string;
  name: string;
  focalLengthMm: number;
}

const lenses: Lens[] = [
  { id: "a", name: "Wide", focalLengthMm: 24 },
  { id: "b", name: "Tele", focalLengthMm: 200 },
];

const columns: TableColumn<Lens>[] = [
  { id: "name", header: "Name", cell: (lens) => lens.name },
  { id: "focal", header: "Focal length", cell: (lens) => `${String(lens.focalLengthMm)} mm` },
];

describe("Table", () => {
  it("shows one row per item and one column per field", () => {
    render(<Table items={lenses} rowKey={(lens) => lens.id} columns={columns} caption="Lenses" />);
    const table = screen.getByRole("table", { name: "Lenses" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Name", "Focal length"]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(
      rows.map((row) =>
        within(row)
          .getAllByRole("cell")
          .map((td) => td.textContent),
      ),
    ).toEqual([
      ["Wide", "24 mm"],
      ["Tele", "200 mm"],
    ]);
  });

  it("names the caret by how many rows it shows when the site gives no label", () => {
    render(
      <Table
        items={lenses}
        rowKey={(lens) => lens.id}
        columns={columns}
        childItems={(lens) => (lens.id === "a" ? [{ ...lens, id: "a2" }] : [])}
      />,
    );
    expect(screen.getByRole("button", { name: "Show 1 more row" })).toBeInTheDocument();
  });

  it("shows just the headers when there are no items", () => {
    render(<Table items={[]} rowKey={(lens: Lens) => lens.id} columns={columns} />);
    expect(screen.getAllByRole("row")).toHaveLength(1);
  });

  it("labels each cell with its column for the stacked phone layout", () => {
    render(<Table items={lenses} rowKey={(lens) => lens.id} columns={columns} />);
    const cells = within(screen.getAllByRole("row")[1] ?? document.body).getAllByRole("cell");
    expect(cells[1]).toHaveAttribute("data-label", "Focal length");
  });

  it("keeps the header in view past 30 rows only", () => {
    const many = (count: number) =>
      Array.from({ length: count }, (_, index) => ({
        id: String(index),
        name: `Lens ${String(index)}`,
        focalLengthMm: index,
      }));
    const { container, rerender } = render(
      <Table items={many(30)} rowKey={(lens) => lens.id} columns={columns} className="site" />,
    );
    const scroller = () => container.querySelector(".site > div");
    expect(scroller()).not.toHaveClass(s.tall ?? "");
    rerender(
      <Table items={many(31)} rowKey={(lens) => lens.id} columns={columns} className="site" />,
    );
    expect(scroller()).toHaveClass(s.tall ?? "");
  });
});

interface Offer {
  id: string;
  store: string;
  priceAud: number;
  others?: Offer[];
}

const offers: Offer[] = [
  {
    id: "camera-house",
    store: "Camera House",
    priceAud: 1299,
    others: [
      { id: "camera-house-kit", store: "Camera House kit", priceAud: 1399 },
      { id: "camera-house-used", store: "Camera House used", priceAud: 999 },
    ],
  },
  { id: "jb", store: "JB", priceAud: 1349 },
];

const offerColumns: TableColumn<Offer>[] = [
  { id: "store", header: "Store", cell: (offer) => <a href={`/${offer.id}`}>{offer.store}</a> },
  { id: "price", header: "Price", cell: (offer) => `$${String(offer.priceAud)}` },
];

const offerTable = (
  <Table
    items={offers}
    rowKey={(offer) => offer.id}
    columns={offerColumns}
    caption="Offers"
    childItems={(offer) => offer.others ?? []}
    expandLabel={(offer, others) => `Show ${String(others.length)} more offers from ${offer.store}`}
  />
);

const bodyRows = () => screen.getAllByRole("row").slice(1);
const rowStores = () => bodyRows().map((row) => within(row).getAllByRole("link")[0]?.textContent);

describe("Table with expandable rows", () => {
  it("starts collapsed and shows a parent's children under it when its caret is pressed", async () => {
    const user = userEvent.setup();
    render(offerTable);
    expect(rowStores()).toEqual(["Camera House", "JB"]);
    const caret = screen.getByRole("button", { name: "Show 2 more offers from Camera House" });
    expect(caret).toHaveAttribute("aria-expanded", "false");

    await user.click(caret);
    expect(caret).toHaveAttribute("aria-expanded", "true");
    expect(rowStores()).toEqual(["Camera House", "Camera House kit", "Camera House used", "JB"]);
    expect(screen.getByRole("status")).toHaveTextContent("2 rows shown");

    await user.click(caret);
    expect(rowStores()).toEqual(["Camera House", "JB"]);
    expect(screen.getByRole("status")).toHaveTextContent("2 rows hidden");
  });

  it("is one tab stop, with the active row's links after it", async () => {
    const user = userEvent.setup();
    render(
      <>
        {offerTable}
        <button type="button">After</button>
      </>,
    );
    await user.tab();
    expect(bodyRows()[0]).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Camera House" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("moves between rows with the arrow keys and expands with right and left", async () => {
    const user = userEvent.setup();
    render(offerTable);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(rowStores()).toHaveLength(4);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(bodyRows()[2]).toHaveFocus();
    expect(bodyRows()[2]).toHaveAttribute("tabindex", "0");
    expect(bodyRows()[0]).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("link", { name: "Camera House" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("link", { name: "Camera House used" })).not.toHaveAttribute("tabindex");

    await user.keyboard("{ArrowLeft}");
    expect(bodyRows()[0]).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(rowStores()).toEqual(["Camera House", "JB"]);
    await user.keyboard("{End}");
    expect(bodyRows()[1]).toHaveFocus();
    await user.keyboard("{Home}{Enter}");
    expect(rowStores()).toHaveLength(4);
  });

  it("shows every row expanded without JavaScript", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(offerTable);
    const stores = [...container.querySelectorAll("tbody tr")].map(
      (row) => row.querySelector("a")?.textContent,
    );
    expect(stores).toEqual(["Camera House", "Camera House kit", "Camera House used", "JB"]);
  });
});
