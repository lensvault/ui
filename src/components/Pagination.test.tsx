import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Pagination, type PaginationProps } from "./Pagination.js";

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

  it("loads one more page from the last one and moves to it, keeping the numbers already shown", async () => {
    const user = userEvent.setup();
    render(<Runs totalPages={3} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(pageButtons()).toEqual(["1", "2"]);
    expect(screen.getByText("Showing page 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Page 1" }));
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(pageButtons()).toEqual(["1", "2"]);
    expect(screen.getByText("Showing page 2")).toBeInTheDocument();
  });

  it("disables the next arrow on the last page once there are no more, and drops the ellipsis", async () => {
    const user = userEvent.setup();
    render(<Runs totalPages={2} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByRole("button", { name: "Next page" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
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
    expect(pageButtons()).toEqual(["1", "2"]);
    expect(screen.getByText("Showing page 2")).toBeInTheDocument();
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
    container.innerHTML = renderToString(<Pagination {...props} />);
    expect(within(container).getByRole("link", { name: "Older" })).toBeInTheDocument();
    act(() => {
      hydrateRoot(container, <Pagination {...props} />);
    });
    expect(within(container).queryByRole("link")).not.toBeInTheDocument();
    expect(within(container).getByRole("button", { name: "Page 1" })).toBeInTheDocument();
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
