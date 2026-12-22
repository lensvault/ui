import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Pagination, type PaginationProps } from "./Pagination.js";
import s from "./Pagination.module.css";
import t from "./text.module.css";

const pageButtons = () =>
  within(screen.getByRole("list"))
    .getAllByRole("button", { name: /^Page / })
    .map((button) => button.textContent);

function Runs({ totalPages, loadMore }: { totalPages: number; loadMore?: () => Promise<void> }) {
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const onLoadMore: PaginationProps["onLoadMore"] = async () => {
    if (loadMore) await loadMore();
    if (pageCount >= totalPages) return false;
    setPageCount(pageCount + 1);
    return true;
  };
  return (
    <>
      <p>Showing page {currentPage}</p>
      <Pagination
        label="Runs pages"
        pageCount={pageCount}
        currentPage={currentPage}
        hasMore={pageCount < totalPages}
        onChange={setCurrentPage}
        onLoadMore={onLoadMore}
      />
    </>
  );
}

function deferred() {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("Pagination", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("is a labelled nav with a number for each loaded page and the current one marked", () => {
    render(
      <Pagination
        label="Runs pages"
        pageCount={3}
        currentPage={2}
        hasMore
        onChange={vi.fn()}
        onLoadMore={vi.fn()}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Runs pages" })).toBeInTheDocument();
    expect(pageButtons()).toEqual(["1", "2", "3"]);
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Page 1" })).not.toHaveAttribute("aria-current");
    expect(screen.getByText("…")).toBeInTheDocument();
  });

  it("moves between loaded pages with the numbers and both arrows", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onLoadMore = vi.fn(() => true);
    render(
      <Pagination
        pageCount={3}
        currentPage={2}
        hasMore
        onChange={onChange}
        onLoadMore={onLoadMore}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Page 3" }));
    await user.click(screen.getByRole("button", { name: "Previous page" }));
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await user.click(screen.getByRole("button", { name: "Page 2" }));
    expect(onChange.mock.calls).toEqual([[3], [1], [3]]);
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it("disables the previous arrow on the first page, keeping it focusable", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Pagination pageCount={2} currentPage={1} hasMore onChange={onChange} onLoadMore={vi.fn()} />,
    );
    const previous = screen.getByRole("button", { name: "Previous page" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    await user.click(previous);
    expect(onChange).not.toHaveBeenCalled();
    expect(previous).toHaveFocus();
  });

  it("shows every number, with no class on its list items, unless told to shorten them", () => {
    render(
      <Pagination
        pageCount={12}
        currentPage={6}
        hasMore={false}
        onChange={vi.fn()}
        onLoadMore={vi.fn()}
      />,
    );
    expect(pageButtons()).toEqual(Array.from({ length: 12 }, (_, index) => String(index + 1)));
    for (const item of screen.getAllByRole("listitem")) expect(item).not.toHaveAttribute("class");
    expect(screen.queryByText("…")).not.toBeInTheDocument();
    expect(screen.queryByText(/ of 12$/)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveAttribute("class", s.status);
  });

  describe("with short numbers", () => {
    const short = (props: Partial<PaginationProps> = {}) => (
      <Pagination
        label="Lens pages"
        pageCount={23}
        currentPage={6}
        hasMore={false}
        numbers="short"
        onChange={vi.fn()}
        onLoadMore={vi.fn()}
        {...props}
      />
    );
    const compactForm = () => screen.getByText(/ of 23$/);

    it("leaves out the middle, with gaps that aren't buttons", () => {
      render(short());
      expect(pageButtons()).toEqual(["1", "4", "5", "6", "7", "8", "23"]);
      expect(screen.getAllByText("…")).toHaveLength(2);
      for (const gap of screen.getAllByText("…"))
        expect(gap).toHaveAttribute("aria-hidden", "true");
    });

    it("marks only the current page", () => {
      render(short());
      expect(screen.getAllByRole("button", { current: "page" })).toEqual([
        screen.getByRole("button", { name: "Page 6" }),
      ]);
    });

    it("goes to the page pressed and keeps focus on it as the numbers move", async () => {
      const onChange = vi.fn();
      const { rerender } = render(short({ onChange }));
      await userEvent.click(screen.getByRole("button", { name: "Page 8" }));
      expect(onChange).toHaveBeenCalledWith(8);
      rerender(short({ onChange, currentPage: 8 }));
      expect(pageButtons()).toEqual(["1", "6", "7", "8", "9", "10", "23"]);
      expect(screen.getByRole("button", { name: "Page 8" })).toHaveFocus();
    });

    it("holds the compact form out of sight until the site shows it", () => {
      render(short());
      expect(compactForm()).toHaveTextContent("Page 6 of 23");
      expect(getComputedStyle(compactForm()).display).toBe("none");
    });

    it.each([
      [99, "Page 23 of 23"],
      [0, "Page 1 of 23"],
    ])("names the nearest real page in the compact form on page %i", (currentPage, text) => {
      render(short({ currentPage }));
      expect(compactForm()).toHaveTextContent(text);
    });

    it.each([
      { numbers: "short", previous: 22 },
      { numbers: "all", previous: 98 },
    ] as const)(
      "steps back from page 99 of 23 to $previous with $numbers numbers",
      async ({ numbers, previous }) => {
        const onChange = vi.fn();
        render(short({ numbers, currentPage: 99, onChange }));
        await userEvent.click(screen.getByRole("button", { name: "Previous page" }));
        expect(onChange).toHaveBeenCalledExactlyOnceWith(previous);
      },
    );

    it("has no compact form when there are no pages", () => {
      render(short({ pageCount: 0, currentPage: 1 }));
      expect(screen.queryByText(/ of 0$/)).not.toBeInTheDocument();
    });

    it("swaps the forms where the site sets the variables", () => {
      const { container } = render(short());
      container.style.setProperty("--pagination-numbers", "none");
      container.style.setProperty("--pagination-compact", "block");
      expect(getComputedStyle(compactForm()).display).toBe("block");
      expect(screen.queryByRole("button", { name: "Page 6" })).not.toBeInTheDocument();
      for (const gap of screen.getAllByText("…")) expect(gap).not.toBeVisible();
      expect(screen.getByRole("button", { name: "Next page" })).toBeInTheDocument();
    });

    it.each([
      { numbers: "short", classes: [s.pagination, s.tall, t.text] },
      { numbers: "all", classes: [s.pagination, t.text] },
    ] as const)(
      "keeps the no-JavaScript links as tall as the pager for short numbers only ($numbers)",
      ({ numbers, classes }) => {
        const container = document.createElement("div");
        container.innerHTML = renderToString(short({ numbers, noScript: { olderHref: "/b" } }));
        expect(within(container).getByRole("navigation")).toHaveAttribute(
          "class",
          classes.join(" "),
        );
      },
    );

    it("shows every loaded page and no compact form while there may be more", () => {
      render(short({ hasMore: true, pageCount: 12 }));
      expect(pageButtons()).toHaveLength(12);
      expect(screen.queryByText(/ of 12$/)).not.toBeInTheDocument();
    });
  });

  it("loads one more page from the last one and moves to it, keeping the numbers already shown", async () => {
    const user = userEvent.setup();
    render(<Runs totalPages={3} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Showing page 2")).toBeInTheDocument();
    expect(pageButtons()).toEqual(["1", "2"]);
    await user.click(screen.getByRole("button", { name: "Page 1" }));
    expect(await screen.findByText("Showing page 1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Showing page 2")).toBeInTheDocument();
    expect(pageButtons()).toEqual(["1", "2"]);
  });

  it("disables the next arrow on the last page once there are no more, and drops the ellipsis", async () => {
    const user = userEvent.setup();
    render(<Runs totalPages={2} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Next page" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });
    expect(screen.queryByText("…")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Page 1" }));
    expect(screen.getByRole("button", { name: "Next page" })).toHaveAttribute(
      "aria-disabled",
      "false",
    );
  });

  it("shows it is loading, ignores more clicks on next and keeps the numbers usable", async () => {
    const user = userEvent.setup();
    const pending = deferred();
    const loadMore = vi.fn(() => pending.promise);
    render(<Runs totalPages={5} loadMore={loadMore} />);
    const next = screen.getByRole("button", { name: "Next page" });
    await user.click(next);
    expect(next).toHaveAccessibleName("Loading next page");
    expect(next).toHaveAttribute("aria-busy", "true");
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading page 2");
    await user.click(next);
    expect(loadMore).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });
    expect(await screen.findByText("Showing page 2")).toBeInTheDocument();
    expect(pageButtons()).toEqual(["1", "2"]);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(next).toHaveAccessibleName("Next page");
  });

  it("stays on a page picked while the next one loads", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const pending = deferred();
    const { rerender } = render(
      <Pagination
        pageCount={2}
        currentPage={2}
        hasMore
        onChange={onChange}
        onLoadMore={() => pending.promise.then(() => true)}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await user.click(screen.getByRole("button", { name: "Page 1" }));
    rerender(
      <Pagination
        pageCount={3}
        currentPage={1}
        hasMore
        onChange={onChange}
        onLoadMore={() => pending.promise.then(() => true)}
      />,
    );
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });
    expect(onChange.mock.calls).toEqual([[1]]);
  });

  it("stays put when the load adds no page", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Pagination
        pageCount={1}
        currentPage={1}
        hasMore
        onChange={onChange}
        onLoadMore={() => Promise.resolve(false)}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("renders plain Newer and Older links on the server when given them", () => {
    const html = renderToString(
      <Pagination
        label="Runs pages"
        pageCount={1}
        currentPage={1}
        hasMore
        onChange={vi.fn()}
        onLoadMore={vi.fn()}
        noScript={{ newerHref: "/runs", olderHref: "/runs?before=42" }}
      />,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    const nav = within(container).getByRole("navigation", { name: "Runs pages" });
    expect(within(nav).getByRole("link", { name: "Newer" })).toHaveAttribute("href", "/runs");
    expect(within(nav).getByRole("link", { name: "Older" })).toHaveAttribute(
      "href",
      "/runs?before=42",
    );
    expect(within(nav).queryByRole("button")).not.toBeInTheDocument();
  });

  it("leaves out a link it isn't given", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <Pagination
        pageCount={1}
        currentPage={1}
        hasMore
        onChange={vi.fn()}
        onLoadMore={vi.fn()}
        noScript={{ olderHref: "/runs?before=42" }}
      />,
    );
    expect(within(container).queryByRole("link", { name: "Newer" })).not.toBeInTheDocument();
    expect(within(container).getByRole("link", { name: "Older" })).toHaveAttribute(
      "href",
      "/runs?before=42",
    );
  });

  it("swaps the links for page numbers once JavaScript runs", () => {
    const props = {
      pageCount: 1,
      currentPage: 1,
      hasMore: true,
      onChange: vi.fn(),
      onLoadMore: vi.fn(),
      noScript: { olderHref: "/runs?before=42" },
    };
    const container = document.createElement("div");
    document.body.append(container);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    container.innerHTML = renderToString(<Pagination {...props} />);
    expect(within(container).getByRole("link", { name: "Older" })).toBeInTheDocument();
    act(() => {
      hydrateRoot(container, <Pagination {...props} />);
    });
    expect(within(container).queryByRole("link")).not.toBeInTheDocument();
    expect(within(container).getByRole("button", { name: "Page 1" })).toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
    container.remove();
  });

  it("does not move to the loaded page when the site changed the page during the load", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const pending = deferred();
    const onLoadMore = () => pending.promise.then(() => true);
    const { rerender } = render(
      <Pagination
        pageCount={2}
        currentPage={2}
        hasMore
        onChange={onChange}
        onLoadMore={onLoadMore}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Next page" }));
    rerender(
      <Pagination
        pageCount={3}
        currentPage={1}
        hasMore
        onChange={onChange}
        onLoadMore={onLoadMore}
      />,
    );
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("reports a rejected load, clears the spinner and keeps the page", async () => {
    const user = userEvent.setup();
    const reportErrorSpy = vi.fn();
    vi.stubGlobal("reportError", reportErrorSpy);
    const failure = new Error("network down");
    const onChange = vi.fn();
    render(
      <Pagination
        pageCount={1}
        currentPage={1}
        hasMore
        onChange={onChange}
        onLoadMore={() => Promise.reject(failure)}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "Next page" })).not.toHaveAttribute("aria-busy");
    expect(onChange).not.toHaveBeenCalled();
    expect(reportErrorSpy).toHaveBeenCalledWith(failure);
  });

  it("ignores a load that settles after the site reset the list", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const pending = deferred();
    const onLoadMore = () => pending.promise.then(() => true);
    const { rerender } = render(
      <Pagination
        pageCount={5}
        currentPage={5}
        hasMore
        onChange={onChange}
        onLoadMore={onLoadMore}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Next page" }));
    rerender(
      <Pagination
        pageCount={1}
        currentPage={1}
        hasMore
        onChange={onChange}
        onLoadMore={onLoadMore}
      />,
    );
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not move after a reset to the same size as the load started from", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const pending = deferred();
    const props = { hasMore: true, onChange, onLoadMore: () => pending.promise.then(() => true) };
    const { rerender } = render(<Pagination {...props} pageCount={1} currentPage={1} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    rerender(<Pagination {...props} pageCount={1} currentPage={1} />);
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("moves once the loaded page arrives after the load settles", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const props = { hasMore: true, onChange, onLoadMore: () => Promise.resolve(true) };
    const { rerender } = render(<Pagination {...props} pageCount={1} currentPage={1} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onChange).not.toHaveBeenCalled();
    rerender(<Pagination {...props} pageCount={2} currentPage={1} />);
    expect(onChange.mock.calls).toEqual([[2]]);
  });

  it("never renders a current page beyond the page count while moving", async () => {
    const user = userEvent.setup();
    const seen: number[] = [];
    function Probe() {
      const [pageCount, setPageCount] = useState(1);
      const [currentPage, setCurrentPage] = useState(1);
      seen.push(currentPage - pageCount);
      return (
        <Pagination
          pageCount={pageCount}
          currentPage={currentPage}
          hasMore
          onChange={setCurrentPage}
          onLoadMore={() => {
            setPageCount(2);
            return Promise.resolve(true);
          }}
        />
      );
    }
    render(<Probe />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });
    expect(Math.max(...seen)).toBeLessThanOrEqual(0);
  });

  it("does not move or bring the spinner back after a reset then a new load", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const first = deferred();
    const second = deferred();
    const loads = [first, second];
    const props = {
      hasMore: true,
      onChange,
      onLoadMore: () => (loads.shift() ?? second).promise.then(() => loads.length === 1),
    };
    const { rerender } = render(<Pagination {...props} pageCount={2} currentPage={2} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByRole("status")).toHaveTextContent("Loading page 3");
    rerender(<Pagination {...props} pageCount={1} currentPage={1} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<Pagination {...props} pageCount={2} currentPage={1} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<Pagination {...props} pageCount={1} currentPage={1} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByRole("status")).toHaveTextContent("Loading page 2");
    await act(async () => {
      first.resolve();
      await first.promise;
    });
    expect(screen.getByRole("status")).toHaveTextContent("Loading page 2");
    await act(async () => {
      second.resolve();
      await second.promise;
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<Pagination {...props} pageCount={3} currentPage={1} />);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not call onChange after unmount, even under StrictMode", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const pending = deferred();
    const { unmount } = render(
      <StrictMode>
        <Pagination
          pageCount={2}
          currentPage={2}
          hasMore
          onChange={onChange}
          onLoadMore={() => pending.promise.then(() => true)}
        />
      </StrictMode>,
    );
    await user.click(screen.getByRole("button", { name: "Next page" }));
    unmount();
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("reports a rejection with a microtask throw when reportError is missing", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("reportError", undefined);
    const thrown: unknown[] = [];
    const original = globalThis.queueMicrotask.bind(globalThis);
    vi.stubGlobal("queueMicrotask", (callback: () => void) => {
      original(() => {
        try {
          callback();
        } catch (error) {
          thrown.push(error);
        }
      });
    });
    const failure = new Error("network down");
    render(
      <Pagination
        pageCount={1}
        currentPage={1}
        hasMore
        onChange={vi.fn()}
        onLoadMore={() => Promise.reject(failure)}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => {
      expect(thrown).toEqual([failure]);
    });
  });

  it("reports a synchronous throw from the load and clears the spinner", async () => {
    const user = userEvent.setup();
    const reportErrorSpy = vi.fn();
    vi.stubGlobal("reportError", reportErrorSpy);
    const failure = new Error("boom");
    render(
      <Pagination
        pageCount={1}
        currentPage={1}
        hasMore
        onChange={vi.fn()}
        onLoadMore={() => {
          throw failure;
        }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => {
      expect(reportErrorSpy).toHaveBeenCalledWith(failure);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("keeps noreferrer on external links and adds the rel hints", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <Pagination
        pageCount={1}
        currentPage={1}
        hasMore
        onChange={vi.fn()}
        onLoadMore={vi.fn()}
        noScript={{ newerHref: "https://example.org/a", olderHref: "/b" }}
      />,
    );
    expect(within(container).getByRole("link", { name: "Newer" })).toHaveAttribute(
      "rel",
      "prev noreferrer",
    );
    expect(within(container).getByRole("link", { name: "Older" })).toHaveAttribute("rel", "next");
  });

  it("marks the next arrow busy only while loading from the last page", async () => {
    const user = userEvent.setup();
    const pending = deferred();
    const props = {
      pageCount: 2,
      hasMore: true,
      onChange: vi.fn(),
      onLoadMore: () => pending.promise.then(() => true),
    };
    const { rerender } = render(<Pagination {...props} currentPage={2} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByRole("button", { name: "Loading next page" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    rerender(<Pagination {...props} currentPage={1} />);
    expect(screen.getByRole("button", { name: "Next page" })).not.toHaveAttribute("aria-busy");
  });
});
