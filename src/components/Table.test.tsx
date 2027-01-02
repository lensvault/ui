import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Table, type TableColumn, type TableProps } from "./Table.js";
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

  it("describes an expandable row by how many rows it shows when the site gives no label", () => {
    render(
      <Table
        items={lenses}
        rowKey={(lens) => lens.id}
        columns={columns}
        childItems={(lens) => (lens.id === "a" ? [{ ...lens, id: "a2" }] : [])}
      />,
    );
    expect(screen.getAllByRole("row")[1]).toHaveAccessibleDescription("1 more row");
  });

  it("stays a plain table without child rows", () => {
    render(<Table items={lenses} rowKey={(lens) => lens.id} columns={columns} caption="Lenses" />);
    expect(screen.queryByRole("treegrid")).not.toBeInTheDocument();
    const row = screen.getAllByRole("row")[1];
    expect(row).not.toHaveAttribute("aria-level");
    expect(row).not.toHaveAttribute("aria-expanded");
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

  it("leaves every key to the page in a plain table", () => {
    render(<Table items={lenses} rowKey={(lens) => lens.id} columns={columns} />);
    const row = screen.getAllByRole("row")[1] ?? document.body;
    for (const key of ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"]) {
      expect(fireEvent.keyDown(row, { key })).toBe(true);
    }
  });

  it("leaves a plain table's rows and links in the tab order as they are", () => {
    const linkColumns: TableColumn<Lens>[] = [
      { id: "name", header: "Name", cell: (lens) => <a href={`/${lens.id}`}>{lens.name}</a> },
    ];
    render(<Table items={lenses} rowKey={(lens) => lens.id} columns={linkColumns} />);
    expect(screen.getByRole("link", { name: "Tele" })).not.toHaveAttribute("tabindex");
    for (const row of screen.getAllByRole("row")) expect(row).not.toHaveAttribute("tabindex");
  });

  it("renders every row of a long table with no vertical box", () => {
    const many = Array.from({ length: 50 }, (_, index) => ({
      id: String(index),
      name: `Lens ${String(index)}`,
      focalLengthMm: index,
    }));
    const { container } = render(
      <Table items={many} rowKey={(lens) => lens.id} columns={columns} className="site" />,
    );
    expect(screen.getAllByRole("row")).toHaveLength(51);
    expect(container.querySelector(".site > div")).toHaveClass(s.scroller ?? "");
    expect(s.tall).toBeUndefined();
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

describe("Table with a sticky header", () => {
  const table = (stickyHeader?: boolean) => (
    <Table
      caption="Lenses"
      items={[{ name: "Art 50mm" }]}
      rowKey={({ name }) => name}
      columns={[{ id: "name", header: "Name", cell: ({ name }) => name }]}
      {...(stickyHeader === undefined ? {} : { stickyHeader })}
    />
  );
  const boxClass = () => screen.getByRole("table").parentElement?.parentElement?.className;

  it("marks its box only when asked, so other tables stay as they were", () => {
    const { rerender } = render(table());
    const plain = boxClass();
    expect(plain).not.toMatch(/sticky/i);
    rerender(table(false));
    expect(boxClass()).toBe(plain);
    rerender(table(true));
    expect(boxClass()).toMatch(/stickyHeader/);
  });

  describe("measuring whether it fits", () => {
    let resize: () => void = () => undefined;

    const stubBox = (clientWidth: number, scrollWidth: number, scrollLeft = 0) => {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(clientWidth);
      vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth);
      vi.spyOn(HTMLElement.prototype, "scrollLeft", "get").mockReturnValue(scrollLeft);
    };
    const resizeTo = (...box: Parameters<typeof stubBox>) => {
      stubBox(...box);
      resize();
    };
    const stubObserver = () => {
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: () => void) {
            resize = callback;
          }
          observe = () => undefined;
          disconnect = () => undefined;
        },
      );
    };
    const frame = () => screen.getByRole("table").parentElement?.parentElement;

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    it("marks the box as fitting only while no column is out of reach", () => {
      stubObserver();
      stubBox(800, 800);
      render(table(true));
      expect(frame()).toHaveAttribute("data-fits");
      resizeTo(800, 801);
      expect(frame()).not.toHaveAttribute("data-fits");
      resizeTo(800, 800, 5);
      expect(frame()).not.toHaveAttribute("data-fits");
      resizeTo(900, 900);
      expect(frame()).toHaveAttribute("data-fits");
    });

    it("drops the space for a page's stuck bar inside boxes that hold the headings", () => {
      stubObserver();
      stubBox(800, 1200);
      const headingTop = (element: Element | null | undefined) =>
        element && getComputedStyle(element).getPropertyValue("--table-heading-top").trim();
      const { container } = render(
        <div ref={(parent) => parent?.style.setProperty("--table-heading-top", "60px")}>
          {table(true)}
        </div>,
      );
      const scroller = () => container.querySelector("table")?.parentElement;
      expect(headingTop(scroller())).toBe("0");
      resizeTo(800, 800);
      expect(headingTop(scroller())).toBe("60px");
    });

    it("never marks a table without a sticky header, and unmarks one that stops being sticky", () => {
      stubObserver();
      stubBox(800, 800);
      const { rerender } = render(table());
      resize();
      expect(frame()).not.toHaveAttribute("data-fits");
      rerender(table(true));
      expect(frame()).toHaveAttribute("data-fits");
      rerender(table(false));
      expect(frame()).not.toHaveAttribute("data-fits");
      resize();
      expect(frame()).not.toHaveAttribute("data-fits");
    });

    it("leaves the server's HTML unmarked, so a wide table scrolls before JavaScript runs", () => {
      const html = renderToString(table(true));
      expect(html).toContain("stickyHeader");
      expect(html).not.toContain("data-fits");
    });
  });
});

describe("Table with expandable rows", () => {
  it("starts collapsed and shows a parent's children under it when its caret is pressed", async () => {
    const user = userEvent.setup();
    const { container } = render(offerTable);
    expect(rowStores()).toEqual(["Camera House", "JB"]);
    const caret = container.querySelector(`.${s.caret ?? ""}`) ?? document.body;
    expect(bodyRows()[0]).toHaveAttribute("aria-expanded", "false");

    await user.click(caret);
    expect(bodyRows()[0]).toHaveAttribute("aria-expanded", "true");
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

  it("is a treegrid whose focusable rows carry their level, place and expanded state", async () => {
    const user = userEvent.setup();
    render(offerTable);
    const grid = screen.getByRole("treegrid", { name: "Offers" });
    expect(grid).toHaveAccessibleDescription(/Right arrow expands a row/);
    const [parent, single] = bodyRows();
    expect(parent).toHaveAttribute("aria-level", "1");
    expect(parent).toHaveAttribute("aria-posinset", "1");
    expect(parent).toHaveAttribute("aria-setsize", "2");
    expect(parent).toHaveAttribute("aria-expanded", "false");
    expect(parent).toHaveAccessibleDescription("Show 2 more offers from Camera House");
    expect(single).not.toHaveAttribute("aria-expanded");

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(parent).toHaveAttribute("aria-expanded", "true");
    const child = bodyRows()[2];
    expect(child).toHaveAttribute("aria-level", "2");
    expect(child).toHaveAttribute("aria-posinset", "2");
    expect(child).toHaveAttribute("aria-setsize", "2");
  });

  it("prevents the left and right arrows only when they act, so they can scroll otherwise", async () => {
    const user = userEvent.setup();
    render(offerTable);
    const [parent, single] = bodyRows();
    if (!parent || !single) throw new Error("rows missing");
    expect(fireEvent.keyDown(single, { key: "ArrowRight" })).toBe(true);
    expect(fireEvent.keyDown(single, { key: "ArrowLeft" })).toBe(true);
    expect(fireEvent.keyDown(single, { key: " " })).toBe(true);
    expect(fireEvent.keyDown(parent, { key: "ArrowLeft" })).toBe(true);
    act(() => {
      parent.focus();
    });
    expect(fireEvent.keyDown(parent, { key: "ArrowRight" })).toBe(false);
    expect(fireEvent.keyDown(parent, { key: "ArrowRight" })).toBe(true);
    const child = bodyRows()[1];
    if (!child) throw new Error("child row missing");
    expect(fireEvent.keyDown(child, { key: "ArrowLeft" })).toBe(false);
    expect(parent).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(rowStores()).toEqual(["Camera House", "JB"]);
  });

  it("takes every kind of control in other rows out of the tab order, even ones added later", async () => {
    function LateButton() {
      const [shown, setShown] = useState(false);
      useEffect(() => {
        const timer = setTimeout(() => {
          setShown(true);
        }, 0);
        return () => {
          clearTimeout(timer);
        };
      }, []);
      return shown ? <button type="button">Late</button> : null;
    }
    const controlColumns: TableColumn<Offer>[] = [
      { id: "store", header: "Store", cell: (offer) => offer.store },
      {
        id: "controls",
        header: "Controls",
        cell: (offer) => (
          <>
            <details>
              <summary>More about {offer.store}</summary>
            </details>
            <span contentEditable suppressContentEditableWarning>
              Note
            </span>
            <LateButton />
          </>
        ),
      },
    ];
    render(
      <Table
        items={offers}
        rowKey={(offer) => offer.id}
        columns={controlColumns}
        childItems={(offer) => offer.others ?? []}
      />,
    );
    const otherRow = bodyRows()[1] ?? document.body;
    await waitFor(() => {
      expect(within(otherRow).getByRole("button", { name: "Late" })).toHaveAttribute(
        "tabindex",
        "-1",
      );
    });
    expect(otherRow.querySelector("summary")).toHaveAttribute("tabindex", "-1");
    expect(otherRow.querySelector("[contenteditable]")).toHaveAttribute("tabindex", "-1");
    const activeRow = bodyRows()[0] ?? document.body;
    expect(within(activeRow).getByRole("button", { name: "Late" })).not.toHaveAttribute("tabindex");
    expect(activeRow.querySelector("summary")).not.toHaveAttribute("tabindex");
  });

  it("names the row in what it announces, so expanding a second row is heard", async () => {
    const user = userEvent.setup();
    const pairs: Offer[] = [
      {
        id: "a",
        store: "Alpha",
        priceAud: 1,
        others: [{ id: "a1", store: "Alpha kit", priceAud: 2 }],
      },
      {
        id: "b",
        store: "Beta",
        priceAud: 3,
        others: [{ id: "b1", store: "Beta kit", priceAud: 4 }],
      },
    ];
    render(
      <Table
        items={pairs}
        rowKey={(offer) => offer.id}
        columns={offerColumns}
        childItems={(offer) => offer.others ?? []}
      />,
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("status")).toHaveTextContent("Alpha: 1 row shown");
    await user.keyboard("{End}{ArrowRight}");
    expect(screen.getByRole("status")).toHaveTextContent("Beta: 1 row shown");
  });

  it("keeps a page's own tabindex change in another row and restores it when the row is active", async () => {
    const user = userEvent.setup();
    render(offerTable);
    const link = screen.getByRole("link", { name: "JB" });
    expect(link).toHaveAttribute("tabindex", "-1");
    link.setAttribute("tabindex", "2");
    await waitFor(() => {
      expect(link).toHaveAttribute("tabindex", "-1");
    });
    await user.tab();
    await user.keyboard("{End}");
    expect(link).toHaveAttribute("tabindex", "2");
  });

  it("keeps the page's own tabindex change in another window's document too", async () => {
    const frame = document.body.appendChild(document.createElement("iframe"));
    try {
      const frameDocument = frame.contentDocument;
      if (!frameDocument) throw new Error("The iframe has no document");
      const user = userEvent.setup({ document: frameDocument });
      const { getByRole, unmount } = render(offerTable, {
        container: frameDocument.body.appendChild(frameDocument.createElement("div")),
        baseElement: frameDocument.body,
      });
      const link = getByRole("link", { name: "JB" });
      link.setAttribute("tabindex", "2");
      await waitFor(() => {
        expect(link).toHaveAttribute("tabindex", "-1");
      });
      await user.tab();
      await user.keyboard("{End}");
      expect(link).toHaveAttribute("tabindex", "2");
      unmount();
    } finally {
      frame.remove();
    }
  });

  it("keeps the page's own tabindex change once the table is moved into another window's document", async () => {
    const frame = document.body.appendChild(document.createElement("iframe"));
    try {
      const { container, unmount } = render(offerTable);
      const link = screen.getByRole("link", { name: "JB" });
      frame.contentDocument?.body.append(container);
      const focusRow = (row: HTMLElement | null | undefined) => {
        act(() => {
          row?.focus();
        });
      };
      focusRow(link.closest("tr"));
      focusRow(container.querySelector<HTMLElement>("tbody tr"));
      link.setAttribute("tabindex", "2");
      await waitFor(() => {
        expect(link.tabIndex).toBe(-1);
      });
      focusRow(link.closest("tr"));
      expect(link.tabIndex).toBe(2);
      unmount();
    } finally {
      frame.remove();
    }
  });

  it("moves focus to the parent when a focused child row is collapsed", async () => {
    const user = userEvent.setup();
    const { container } = render(offerTable);
    await user.tab();
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(bodyRows()[1]).toHaveFocus();
    fireEvent.click(container.querySelector(`.${s.caret ?? ""}`) ?? document.body);
    expect(rowStores()).toEqual(["Camera House", "JB"]);
    expect(bodyRows()[0]).toHaveFocus();
    expect(bodyRows()[0]).toHaveAttribute("tabindex", "0");
  });

  it("limits the sticky first column to 70% of the box by publishing the box width", () => {
    const clientWidth = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    try {
      const { container } = render(
        <Table items={lenses} rowKey={(lens) => lens.id} columns={columns} caption="Lenses" />,
      );
      const frame = [...container.querySelectorAll<HTMLElement>("div")].find((element) =>
        element.style.getPropertyValue("--table-box-width"),
      );
      expect(frame?.style.getPropertyValue("--table-box-width")).toBe("300px");
    } finally {
      clientWidth.mockRestore();
    }
  });

  it("shows every row expanded without JavaScript, as a plain table", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(offerTable);
    const stores = [...container.querySelectorAll("tbody tr")].map(
      (row) => row.querySelector("a")?.textContent,
    );
    expect(stores).toEqual(["Camera House", "Camera House kit", "Camera House used", "JB"]);
    expect(container.querySelector("table[role], tr[aria-level]")).toBeNull();
    expect(container.querySelector("tr[tabindex]")).toBeNull();
  });
});

describe("Table whose rows could expand but have nothing to", () => {
  const singles = offers.slice(1);
  const table = (items: readonly Offer[]) => (
    <Table
      items={items}
      rowKey={(offer) => offer.id}
      columns={offerColumns}
      childItems={(offer) => offer.others ?? []}
    />
  );

  it("is still a treegrid with one tab stop, whose rows have a level and place but no expanded state", async () => {
    const user = userEvent.setup();
    render(table([...singles, { id: "ted", store: "Teds", priceAud: 1 }]));
    expect(screen.getByRole("treegrid")).toBeInTheDocument();
    const [first, second] = bodyRows();
    expect(second).toHaveAttribute("aria-level", "1");
    expect(second).toHaveAttribute("aria-posinset", "2");
    expect(second).toHaveAttribute("aria-setsize", "2");
    expect(second).not.toHaveAttribute("aria-expanded");
    await user.tab();
    expect(first).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(second).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Teds" })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("describes only the keys that do something", async () => {
    const user = userEvent.setup();
    const moves = "Up and down arrows move between rows.";
    const expands = "Right arrow expands a row, left arrow collapses it.";
    const { rerender } = render(table(singles));
    const treegrid = screen.getByRole("treegrid");
    expect(treegrid).not.toHaveAttribute("aria-describedby");

    rerender(table([...singles, { id: "ted", store: "Teds", priceAud: 1 }]));
    expect(treegrid).toHaveAccessibleDescription(moves);

    rerender(table(offers.slice(0, 1)));
    expect(treegrid).toHaveAccessibleDescription(expands);
    expect(bodyRows()[0]).toHaveAccessibleDescription("2 more rows");
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(treegrid).toHaveAccessibleDescription(`${moves} ${expands}`);
  });

  it("keeps no room for a caret", () => {
    const { container } = render(table(singles));
    for (const lead of container.querySelectorAll(`.${s.lead ?? ""}`)) {
      expect(lead.children).toHaveLength(1);
    }
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the same rows and the focus as expandable rows go and come back", () => {
    const { rerender } = render(table(offers));
    const row = bodyRows()[1];
    const link = screen.getByRole("link", { name: "JB" });
    for (const focused of [row, link]) {
      act(() => {
        focused?.focus();
      });
      for (const items of [singles, offers]) {
        rerender(table(items));
        expect(bodyRows().at(-1)).toBe(row);
        expect(focused).toHaveFocus();
        expect(row).toHaveAttribute("tabindex", "0");
      }
    }
  });

  it("has no tab stop and describes no keys when it is empty", async () => {
    const user = userEvent.setup();
    const { container } = render(table([]));
    expect(screen.getByRole("treegrid")).not.toHaveAttribute("aria-describedby");
    expect(container.querySelector("[tabindex]")).toBeNull();
    await user.tab();
    expect(document.body).toHaveFocus();
  });
});

describe("Table that expands from a cell", () => {
  const cellTable = (items: readonly Offer[] = offers) => (
    <Table
      items={items}
      rowKey={(offer) => offer.id}
      columns={[
        {
          id: "store",
          header: "Store",
          cell: (offer, expandButton) => (
            <>
              <a href={`/${offer.id}`}>{offer.store}</a>
              {expandButton}
            </>
          ),
        },
        { id: "price", header: "Price", cell: (offer) => `$${String(offer.priceAud)}` },
      ]}
      caption="Offers"
      childItems={(offer) => offer.others ?? []}
      expandLabel={(_offer, others) => `${String(others.length)} other offers`}
      expandFrom="cell"
    />
  );
  const button = () => screen.getByRole("button", { name: "2 other offers" });

  it("keeps no room for a caret on any row or the heading, open or closed", async () => {
    const user = userEvent.setup();
    const { container } = render(cellTable());
    await user.click(button());
    expect(bodyRows()).toHaveLength(4);
    for (const lead of container.querySelectorAll(`.${s.lead ?? ""}`)) {
      expect(lead.children).toHaveLength(1);
    }
    expect(container.querySelector(`.${s.caret ?? ""}`)).toBeNull();
    expect(bodyRows().map((row) => row.classList.contains(s.flushChild ?? ""))).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  it("gives a button only to a row that expands, which says its state and opens and closes the row", async () => {
    const user = userEvent.setup();
    render(cellTable());
    expect(screen.getAllByRole("button")).toEqual([button()]);
    expect(button()).toHaveAttribute("aria-expanded", "false");
    await user.click(button());
    expect(button()).toHaveAttribute("aria-expanded", "true");
    expect(bodyRows()[0]).toHaveAttribute("aria-expanded", "true");
    expect(rowStores()).toEqual(["Camera House", "Camera House kit", "Camera House used", "JB"]);
    await user.click(button());
    expect(rowStores()).toEqual(["Camera House", "JB"]);
  });

  it("works from the keyboard on the row and on the button, which only the active row has in the tab order", async () => {
    const user = userEvent.setup();
    render(cellTable());
    await user.tab();
    expect(bodyRows()[0]).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(bodyRows()).toHaveLength(4);
    await user.keyboard("{ArrowLeft}");
    expect(bodyRows()).toHaveLength(2);
    await user.tab();
    await user.tab();
    expect(button()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(bodyRows()).toHaveLength(4);
    expect(button()).toHaveFocus();
    await user.keyboard(" ");
    expect(bodyRows()).toHaveLength(2);
    act(() => {
      bodyRows()[1]?.focus();
    });
    await waitFor(() => {
      expect(button()).toHaveAttribute("tabindex", "-1");
    });
  });

  it("says the button's words once: not in the row's description, nor in what it announces", async () => {
    const user = userEvent.setup();
    render(cellTable());
    expect(bodyRows()[0]).not.toHaveAttribute("aria-describedby");
    await user.click(button());
    expect(screen.getByRole("status").textContent).toBe("Camera House: 2 rows shown");
    expect(button()).toBeInTheDocument();
  });

  it("names the row it announces when the table is in another window's document", async () => {
    const frame = document.body.appendChild(document.createElement("iframe"));
    try {
      const frameDocument = frame.contentDocument;
      if (!frameDocument) throw new Error("The iframe has no document");
      const user = userEvent.setup({ document: frameDocument });
      const { getByRole, unmount } = render(cellTable(), {
        container: frameDocument.body.appendChild(frameDocument.createElement("div")),
        baseElement: frameDocument.body,
      });
      await user.click(getByRole("button", { name: "2 other offers" }));
      expect(getByRole("status").textContent).toBe("Camera House: 2 rows shown");
      unmount();
    } finally {
      frame.remove();
    }
  });
});

describe("Table whose site keeps the open rows", () => {
  const parentKey = "camera-house";
  const table = (props: Partial<TableProps<Offer>>) => (
    <Table
      items={offers}
      rowKey={(offer) => offer.id}
      columns={offerColumns}
      childItems={(offer) => offer.others ?? []}
      {...props}
    />
  );
  const changes = () => vi.fn<(keys: ReadonlySet<string>) => void>();
  const focusRow = (index: number) => {
    act(() => {
      bodyRows()[index]?.focus();
    });
  };
  const press = (key: string) => {
    focusRow(0);
    fireEvent.keyDown(bodyRows()[0] ?? document.body, { key });
  };

  it("shows exactly the rows it is given open, from the first render, and says nothing of them", () => {
    const { rerender } = render(table({ expandedKeys: new Set([parentKey]) }));
    expect(bodyRows()).toHaveLength(4);
    expect(bodyRows()[0]).toHaveAttribute("aria-expanded", "true");
    rerender(table({ expandedKeys: new Set() }));
    expect(bodyRows()).toHaveLength(2);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("asks for a change once, keeping other keys, and waits for the site to make it", () => {
    const onExpandedChange = changes();
    const { rerender } = render(table({ expandedKeys: new Set(["elsewhere"]), onExpandedChange }));
    press("ArrowRight");
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(new Set(["elsewhere", parentKey]));
    expect(bodyRows()).toHaveLength(2);
    rerender(table({ expandedKeys: new Set(["elsewhere", parentKey]), onExpandedChange }));
    expect(bodyRows()).toHaveLength(4);
    press("ArrowLeft");
    expect(onExpandedChange).toHaveBeenCalledTimes(2);
    expect(onExpandedChange).toHaveBeenLastCalledWith(new Set(["elsewhere"]));
  });

  it("announces the visitor's change once the site makes it, and none the site makes itself", async () => {
    const user = userEvent.setup();
    function Site() {
      const [expandedKeys, setExpandedKeys] = useState<ReadonlySet<string>>(() => new Set());
      return (
        <>
          {table({ expandedKeys, onExpandedChange: setExpandedKeys })}
          <button
            type="button"
            onClick={() => {
              setExpandedKeys(new Set());
            }}
          >
            Close all
          </button>
        </>
      );
    }
    render(<Site />);
    const status = screen.getByRole("status");
    const observer = new MutationObserver(() => undefined);
    observer.observe(status, { childList: true, subtree: true, characterData: true });
    press("ArrowRight");
    expect(status).toHaveTextContent("Camera House: 2 rows shown");
    expect(observer.takeRecords()).not.toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Close all" }));
    expect(bodyRows()).toHaveLength(2);
    expect(observer.takeRecords()).toHaveLength(0);
    press("ArrowRight");
    expect(status).toHaveTextContent("Camera House: 2 rows shown");
    expect(observer.takeRecords()).not.toHaveLength(0);
    expect(screen.getByRole("status")).toBe(status);
  });

  it("says nothing and leaves the focus when the site refuses a change, even if it makes it later", () => {
    const { container, rerender } = render(table({ expandedKeys: new Set([parentKey]) }));
    focusRow(1);
    fireEvent.click(container.querySelector(`.${s.caret ?? ""}`) ?? document.body);
    expect(bodyRows()[1]).toHaveFocus();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(table({ expandedKeys: new Set() }));
    expect(bodyRows()[0]).toHaveFocus();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("keeps a row open as it moves, goes and comes back", () => {
    const expandedKeys = new Set([parentKey]);
    const { rerender } = render(table({ expandedKeys }));
    rerender(table({ expandedKeys, items: offers.toReversed() }));
    expect(rowStores()).toEqual(["JB", "Camera House", "Camera House kit", "Camera House used"]);
    rerender(table({ expandedKeys, items: offers.slice(1) }));
    expect(rowStores()).toEqual(["JB"]);
    rerender(table({ expandedKeys }));
    expect(bodyRows()).toHaveLength(4);
  });

  it("opens only rows that have children, whatever other keys it is given", () => {
    render(table({ expandedKeys: new Set([parentKey, "camera-house-kit", "jb"]) }));
    expect(bodyRows().map((row) => row.classList.contains(s.open ?? ""))).toEqual([
      true,
      false,
      false,
      false,
    ]);
    focusRow(1);
    fireEvent.keyDown(bodyRows()[1] ?? document.body, { key: "ArrowLeft" });
    expect(bodyRows()[0]).toHaveFocus();
  });

  it("moves the focus to a row the site closes when one of its children had it, and leaves it alone otherwise", () => {
    const { rerender } = render(table({ expandedKeys: new Set([parentKey]) }));
    focusRow(3);
    rerender(table({ expandedKeys: new Set() }));
    expect(bodyRows()[1]).toHaveFocus();
    rerender(table({ expandedKeys: new Set([parentKey]) }));
    act(() => {
      screen.getByRole("link", { name: "Camera House used" }).focus();
    });
    rerender(table({ expandedKeys: new Set() }));
    expect(bodyRows()[0]).toHaveFocus();
  });

  it("doesn't scroll to a row the site closes when it moves the focus there", () => {
    const { rerender } = render(table({ expandedKeys: new Set([parentKey]) }));
    focusRow(1);
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    rerender(table({ expandedKeys: new Set() }));
    expect(bodyRows()[0]).toHaveFocus();
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    focus.mockRestore();
  });

  it("keeps the tab stop on a row the site closes when one of its children was it", () => {
    const items = offers.toReversed();
    const { rerender } = render(table({ items, expandedKeys: new Set([parentKey]) }));
    focusRow(2);
    act(() => {
      bodyRows()[2]?.blur();
    });
    rerender(table({ items, expandedKeys: new Set() }));
    expect(bodyRows().map((row) => row.tabIndex)).toEqual([-1, 0]);
    expect(document.body).toHaveFocus();
  });

  it("leaves the focus where it went when the control that had it is removed before its row closes", () => {
    const search = <input aria-label="Search" />;
    const withoutLinks = offerColumns.slice(1);
    const { rerender } = render(
      <>
        {search}
        {table({ expandedKeys: new Set([parentKey]) })}
      </>,
    );
    act(() => {
      screen.getByRole("link", { name: "Camera House kit" }).focus();
    });
    rerender(
      <>
        {search}
        {table({ expandedKeys: new Set([parentKey]), columns: withoutLinks })}
      </>,
    );
    act(() => {
      screen.getByRole("textbox").focus();
    });
    rerender(
      <>
        {search}
        {table({ expandedKeys: new Set(), columns: withoutLinks })}
      </>,
    );
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("leaves the focus nowhere if the control that had it was removed before the site closed its row", async () => {
    const { rerender } = render(table({ expandedKeys: new Set([parentKey]) }));
    act(() => {
      screen.getByRole("link", { name: "Camera House kit" }).focus();
    });
    await act(async () => {
      rerender(table({ expandedKeys: new Set([parentKey]), columns: offerColumns.slice(1) }));
      await Promise.resolve();
    });
    expect(document.body).toHaveFocus();
    rerender(table({ expandedKeys: new Set(), columns: offerColumns.slice(1) }));
    expect(document.body).toHaveFocus();
  });

  it("leaves the focus nowhere if that control removed itself, without the table rendering", async () => {
    const Dismiss = () => {
      const [shown, setShown] = useState(true);
      const hide = () => {
        setShown(false);
      };
      return (
        shown && (
          <button type="button" onClick={hide}>
            Dismiss
          </button>
        )
      );
    };
    const columns = [{ id: "dismiss", header: "Dismiss", cell: () => <Dismiss /> }];
    const { rerender } = render(table({ expandedKeys: new Set([parentKey]), columns }));
    await userEvent.setup().click(within(bodyRows()[1] ?? document.body).getByRole("button"));
    expect(document.body).toHaveFocus();
    rerender(table({ expandedKeys: new Set(), columns }));
    expect(document.body).toHaveFocus();
  });

  it("moves the focus to a row the site closes in the update that removes the control that had it", () => {
    const { rerender } = render(table({ expandedKeys: new Set([parentKey]) }));
    act(() => {
      screen.getByRole("link", { name: "Camera House kit" }).focus();
    });
    rerender(table({ expandedKeys: new Set(), columns: offerColumns.slice(1) }));
    expect(bodyRows()[0]).toHaveFocus();
  });

  it("leaves the focus to a field that takes it as the row closes", () => {
    const { rerender } = render(<>{table({ expandedKeys: new Set([parentKey]) })}</>);
    focusRow(1);
    rerender(
      <>
        {table({ expandedKeys: new Set() })}
        <input ref={(field) => field?.focus()} />
      </>,
    );
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("still moves the focus to a row the site closes while the visitor is in another window", () => {
    const { rerender } = render(table({ expandedKeys: new Set([parentKey]) }));
    focusRow(1);
    fireEvent.blur(bodyRows()[1] ?? document.body);
    rerender(table({ expandedKeys: new Set() }));
    expect(bodyRows()[0]).toHaveFocus();
  });

  it("leaves the focus nowhere if the visitor left the row before the site closed it", () => {
    const { rerender } = render(table({ expandedKeys: new Set([parentKey]) }));
    focusRow(1);
    act(() => {
      bodyRows()[1]?.blur();
    });
    rerender(table({ expandedKeys: new Set() }));
    expect(document.body).toHaveFocus();
  });

  it("keeps the open rows itself without them, and still says when they change", () => {
    const onExpandedChange = changes();
    render(table({ onExpandedChange }));
    press("ArrowRight");
    expect(bodyRows()).toHaveLength(4);
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(new Set([parentKey]));
  });

  it("leaves a row given open unhidden in the server's HTML", () => {
    const hidden = s.hiddenUntilExpanded ?? "";
    expect(renderToString(table({ expandedKeys: new Set() }))).toContain(hidden);
    expect(renderToString(table({ expandedKeys: new Set([parentKey]) }))).not.toContain(hidden);
  });
});
