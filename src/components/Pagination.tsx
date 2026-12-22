import { useEffect, useLayoutEffect, useReducer, useRef, useSyncExternalStore } from "react";
import { cx } from "./cx.js";
import { isExternalHref } from "./is-external-href.js";
import { Link } from "./Link.js";
import s from "./Pagination.module.css";
import { shortPageNumbers } from "./short-page-numbers.js";
import t from "./text.module.css";

export interface PaginationNoScriptLinks {
  newerHref?: string;
  olderHref?: string;
}

export interface PaginationProps {
  pageCount: number;
  currentPage: number;
  hasMore: boolean;
  numbers?: "all" | "short";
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

interface LoadMove {
  id: number;
  page: number;
  startPageCount: number;
  startPage: number;
}

interface LoadState {
  loading?: LoadMove;
  moving?: LoadMove;
}

type LoadAction =
  | { type: "start"; load: LoadMove }
  | { type: "settled"; id: number; added: boolean }
  | { type: "clear" }
  | { type: "clearMove" };

const loadReducer = (state: LoadState, action: LoadAction): LoadState => {
  switch (action.type) {
    case "start":
      return { loading: action.load };
    case "settled":
      if (state.loading?.id !== action.id) return state;
      return action.added ? { moving: state.loading } : {};
    case "clear":
      return {};
    case "clearMove":
      return state.loading ? { loading: state.loading } : {};
  }
};

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const reportFailure = (error: unknown) => {
  if (typeof globalThis.reportError === "function") globalThis.reportError(error);
  else
    queueMicrotask(() => {
      throw error;
    });
};

const pageNumbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

export function Pagination({
  pageCount,
  currentPage,
  hasMore,
  numbers = "all",
  onChange,
  onLoadMore,
  label = "Pages",
  noScript,
  className,
}: PaginationProps) {
  const hydrated = useHydrated();
  const short = numbers === "short" && !hasMore;
  const [{ loading: pendingLoad, moving }, dispatch] = useReducer(loadReducer, {});
  const loadIdRef = useRef(0);
  const onChangeRef = useRef(onChange);

  useIsomorphicLayoutEffect(() => {
    onChangeRef.current = onChange;
  });

  if (pendingLoad !== undefined && pageCount < pendingLoad.startPageCount) {
    dispatch({ type: "clear" });
  } else if (
    moving !== undefined &&
    (pageCount < moving.startPageCount || currentPage !== moving.startPage)
  ) {
    dispatch({ type: "clearMove" });
  }

  const moveReady = moving !== undefined && pageCount >= moving.page ? moving : undefined;

  useEffect(() => {
    if (moveReady) onChangeRef.current(moveReady.page);
  }, [moveReady]);

  if (noScript && !hydrated) {
    return (
      <nav aria-label={label} className={cx(s.pagination, short && s.tall, t.text, className)}>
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

  const loadingPage = pendingLoad?.page;
  const loading = loadingPage !== undefined;
  const onLast = currentPage >= pageCount;
  const nearestPage = Math.min(Math.max(currentPage, 1), pageCount);
  const stepBackFrom = short ? nearestPage : currentPage;
  const onFirst = stepBackFrom <= 1;
  const nextUnavailable = onLast && (!hasMore || loading);

  const slots = short ? shortPageNumbers(pageCount, currentPage) : pageNumbers(pageCount);

  const loadMore = () => {
    loadIdRef.current += 1;
    const id = loadIdRef.current;
    dispatch({
      type: "start",
      load: { id, page: pageCount + 1, startPageCount: pageCount, startPage: currentPage },
    });
    new Promise<boolean>((resolve) => {
      resolve(onLoadMore());
    })
      .then((added) => {
        dispatch({ type: "settled", id, added });
      })
      .catch((error: unknown) => {
        dispatch({ type: "settled", id, added: false });
        reportFailure(error);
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
              if (!onFirst) onChange(stepBackFrom - 1);
            }}
          >
            <span aria-hidden="true">‹</span>
          </button>
        </li>
        {slots.map((slot, index) =>
          slot === "gap" ? (
            <li key={index === 1 ? "gap-start" : "gap-end"} aria-hidden="true" className={s.gap}>
              …
            </li>
          ) : (
            <li key={slot} className={short ? s.number : undefined}>
              <button
                type="button"
                className={s.page}
                aria-label={`Page ${String(slot)}`}
                aria-current={slot === currentPage ? "page" : undefined}
                onClick={() => {
                  if (slot !== currentPage) onChange(slot);
                }}
              >
                {slot}
              </button>
            </li>
          ),
        )}
        {short && pageCount > 0 && (
          <li className={s.compact}>
            <span className={s.unseen}>Page </span>
            {nearestPage} of {pageCount}
          </li>
        )}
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
