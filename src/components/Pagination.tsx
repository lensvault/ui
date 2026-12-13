import { useRef, useState, useSyncExternalStore } from "react";
import { cx } from "./cx.js";
import { Link } from "./Link.js";
import s from "./Pagination.module.css";
import t from "./text.module.css";

export interface PaginationNoScriptLinks {
  newerHref?: string;
  olderHref?: string;
}

export interface PaginationProps {
  pageCount: number;
  currentPage: number;
  hasMore: boolean;
  onChange: (page: number) => void;
  onLoadMore: () => boolean | Promise<boolean>;
  label?: string;
  noScript?: PaginationNoScriptLinks;
  className?: string;
}

const noSubscription = () => () => undefined;
const useHydrated = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

const pageNumbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

export function Pagination({
  pageCount,
  currentPage,
  hasMore,
  onChange,
  onLoadMore,
  label = "Pages",
  noScript,
  className,
}: PaginationProps) {
  const hydrated = useHydrated();
  const [loadingPage, setLoadingPage] = useState<number>();
  const movedWhileLoadingRef = useRef(false);

  if (noScript && !hydrated) {
    return (
      <nav aria-label={label} className={cx(s.pagination, t.text, className)}>
        {noScript.newerHref !== undefined && (
          <Link href={noScript.newerHref} rel="prev">
            Newer
          </Link>
        )}
        {noScript.olderHref !== undefined && (
          <Link href={noScript.olderHref} rel="next">
            Older
          </Link>
        )}
      </nav>
    );
  }

  const loading = loadingPage !== undefined;
  const onFirst = currentPage <= 1;
  const onLast = currentPage >= pageCount;
  const nextUnavailable = onLast && (!hasMore || loading);

  const goTo = (page: number) => {
    if (loading) movedWhileLoadingRef.current = true;
    onChange(page);
  };

  const loadMore = () => {
    const nextPage = pageCount + 1;
    const result = onLoadMore();
    movedWhileLoadingRef.current = false;
    setLoadingPage(nextPage);
    void Promise.resolve(result)
      .then((added) => {
        if (added && !movedWhileLoadingRef.current) onChange(nextPage);
      })
      .finally(() => {
        setLoadingPage(undefined);
      });
  };

  const next = () => {
    if (!onLast) goTo(currentPage + 1);
    else if (!nextUnavailable) loadMore();
  };

  return (
    <nav aria-label={label} className={cx(s.pagination, t.text, className)}>
      <ul className={s.list}>
        <li>
          <button
            type="button"
            className={s.arrow}
            aria-label="Previous page"
            aria-disabled={onFirst}
            onClick={() => {
              if (!onFirst) goTo(currentPage - 1);
            }}
          >
            <span aria-hidden="true">‹</span>
          </button>
        </li>
        {pageNumbers(pageCount).map((page) => (
          <li key={page}>
            <button
              type="button"
              className={s.page}
              aria-label={`Page ${String(page)}`}
              aria-current={page === currentPage ? "page" : undefined}
              onClick={() => {
                if (page !== currentPage) goTo(page);
              }}
            >
              {page}
            </button>
          </li>
        ))}
        {(hasMore || loading) && (
          <li aria-hidden="true" className={cx(s.more, loading && s.loading)}>
            {loading ? "" : "…"}
          </li>
        )}
        <li>
          <button
            type="button"
            className={s.arrow}
            aria-label={loading && onLast ? "Loading next page" : "Next page"}
            aria-disabled={nextUnavailable}
            aria-busy={loading || undefined}
            onClick={next}
          >
            <span aria-hidden="true">›</span>
          </button>
        </li>
      </ul>
      <span role="status" className={s.status}>
        {loadingPage === undefined ? "" : `Loading page ${String(loadingPage)}`}
      </span>
    </nav>
  );
}
