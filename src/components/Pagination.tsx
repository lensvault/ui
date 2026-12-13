import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cx } from "./cx.js";
import { isExternalHref } from "./is-external-href.js";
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

const relFor = (rel: string, href: string) => (isExternalHref(href) ? `${rel} noreferrer` : rel);

interface PendingLoad {
  id: number;
  page: number;
  startPageCount: number;
}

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
  const [pendingLoad, setPendingLoad] = useState<PendingLoad>();
  const currentPageRef = useRef(currentPage);
  const pageCountRef = useRef(pageCount);
  const latestLoadIdRef = useRef(0);

  useEffect(() => {
    currentPageRef.current = currentPage;
    pageCountRef.current = pageCount;
  });

  if (noScript && !hydrated) {
    return (
      <nav aria-label={label} className={cx(s.pagination, t.text, className)}>
        {noScript.newerHref !== undefined && (
          <Link href={noScript.newerHref} rel={relFor("prev", noScript.newerHref)}>
            Newer
          </Link>
        )}
        {noScript.olderHref !== undefined && (
          <Link href={noScript.olderHref} rel={relFor("next", noScript.olderHref)}>
            Older
          </Link>
        )}
      </nav>
    );
  }

  const loadingPage =
    pendingLoad !== undefined && pageCount >= pendingLoad.startPageCount
      ? pendingLoad.page
      : undefined;
  const loading = loadingPage !== undefined;
  const onFirst = currentPage <= 1;
  const onLast = currentPage >= pageCount;
  const nextUnavailable = onLast && (!hasMore || loading);

  const loadMore = () => {
    const id = latestLoadIdRef.current + 1;
    latestLoadIdRef.current = id;
    const load = { id, page: pageCount + 1, startPageCount: pageCount };
    const startedOnPage = currentPageRef.current;
    const result = onLoadMore();
    setPendingLoad(load);
    void Promise.resolve(result)
      .then((added) => {
        const stillCurrent =
          latestLoadIdRef.current === id &&
          pageCountRef.current >= load.startPageCount &&
          currentPageRef.current === startedOnPage;
        if (added && stillCurrent) onChange(load.page);
      })
      .catch((error: unknown) => {
        reportError(error);
      })
      .finally(() => {
        setPendingLoad((current) => (current?.id === id ? undefined : current));
      });
  };

  const next = () => {
    if (!onLast) onChange(currentPage + 1);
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
              if (!onFirst) onChange(currentPage - 1);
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
                if (page !== currentPage) onChange(page);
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
            aria-busy={(loading && onLast) || undefined}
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
