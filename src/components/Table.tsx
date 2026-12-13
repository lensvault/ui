import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cx } from "./cx.js";
import { hasContent } from "./has-content.js";
import s from "./Table.module.css";
import t from "./text.module.css";

export interface TableColumn<T> {
  id: string;
  header: ReactNode;
  label?: string;
  cell: (item: T) => ReactNode;
}

export interface TableProps<T> {
  items: readonly T[];
  rowKey: (item: T) => string;
  columns: readonly TableColumn<T>[];
  caption?: ReactNode;
  className?: string;
  childItems?: (item: T) => readonly T[];
  expandLabel?: (item: T, children: readonly T[]) => string;
}

interface Row<T> {
  item: T;
  key: string;
  parentKey?: string;
  children: readonly T[];
  lastInGroup: boolean;
  hiddenUntilExpanded: boolean;
}

const stickyHeaderRows = 30;
const tabbable = "a[href], button, input, select, textarea, [tabindex]";
const originalTabIndex = "data-table-tabindex";

const noSubscription = () => () => undefined;
const useHydrated = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

const countRows = (count: number) => (count === 1 ? "1 row" : `${String(count)} rows`);
const defaultExpandLabel = (_item: unknown, children: readonly unknown[]) =>
  `Show ${countRows(children.length).replace(" ", " more ")}`;

const cardLabel = <T,>(column: TableColumn<T>) =>
  column.label ?? (typeof column.header === "string" ? column.header : undefined);

const caretIcon = (
  <svg viewBox="0 0 14 14" aria-hidden="true">
    <path d="M5 1.5 10.5 7 5 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

function useCutEdges() {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = frameRef.current;
    const scroller = scrollerRef.current;
    if (!frame || !scroller) return;
    const update = () => {
      const { scrollLeft, clientWidth, scrollWidth } = scroller;
      frame.toggleAttribute("data-cut-start", scrollLeft > 0);
      frame.toggleAttribute("data-cut-end", scrollLeft + clientWidth < scrollWidth - 1);
    };
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);
  return { frameRef, scrollerRef };
}

// Only the active row's controls stay in the tab order, so the table is one tab stop. The cells'
// content is the site's, so its tab order is changed in the DOM and restored when the row is active.
function keepOneTabStop(body: HTMLTableSectionElement, activeKey: string | undefined) {
  for (const row of body.rows) {
    const active = row.dataset.rowKey === activeKey;
    for (const control of row.querySelectorAll<HTMLElement>(tabbable)) {
      if (control.dataset.caret !== undefined) continue;
      const saved = control.getAttribute(originalTabIndex);
      if (active && saved !== null) {
        if (saved === "") control.removeAttribute("tabindex");
        else control.setAttribute("tabindex", saved);
        control.removeAttribute(originalTabIndex);
      } else if (!active && saved === null) {
        control.setAttribute(originalTabIndex, control.getAttribute("tabindex") ?? "");
        control.tabIndex = -1;
      }
    }
  }
}

export function Table<T>({
  items,
  rowKey,
  columns,
  caption,
  className,
  childItems,
  expandLabel = defaultExpandLabel,
}: TableProps<T>) {
  const hydrated = useHydrated();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [chosenKey, setChosenKey] = useState<string>();
  const [announcement, setAnnouncement] = useState("");
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const { frameRef, scrollerRef } = useCutEdges();

  const rows: Row<T>[] = [];
  for (const item of items) {
    const key = rowKey(item);
    const children = childItems?.(item) ?? [];
    rows.push({ item, key, children, lastInGroup: false, hiddenUntilExpanded: false });
    const open = expanded.has(key);
    if (hydrated && !open) continue;
    children.forEach((child, index) => {
      rows.push({
        item: child,
        key: rowKey(child),
        parentKey: key,
        children: [],
        lastInGroup: index === children.length - 1,
        hiddenUntilExpanded: !open,
      });
    });
  }
  const expandable = rows.some((row) => row.children.length > 0);
  const activeKey = rows.some((row) => row.key === chosenKey) ? chosenKey : rows[0]?.key;

  useEffect(() => {
    if (bodyRef.current) keepOneTabStop(bodyRef.current, activeKey);
  });

  const toggle = (row: Row<T>) => {
    const open = !expanded.has(row.key);
    const next = new Set(expanded);
    if (open) next.add(row.key);
    else next.delete(row.key);
    setExpanded(next);
    setAnnouncement(`${countRows(row.children.length)} ${open ? "shown" : "hidden"}`);
  };

  const focusRow = (index: number) => {
    const target = rows[index];
    if (!target) return;
    setChosenKey(target.key);
    bodyRef.current?.rows[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: Row<T>, index: number) => {
    const onCaret = event.target instanceof HTMLElement && event.target.dataset.caret !== undefined;
    if (event.target !== event.currentTarget && !onCaret) return;
    if (onCaret && (event.key === "Enter" || event.key === " ")) return;
    const open = expanded.has(row.key);
    const parentIndex = rows.findIndex((each) => each.key === row.parentKey);
    const toggleOwn = () => {
      if (row.children.length > 0) toggle(row);
    };
    const moves: Record<string, () => void> = {
      ArrowDown: () => {
        focusRow(index + 1);
      },
      ArrowUp: () => {
        focusRow(index - 1);
      },
      Home: () => {
        focusRow(0);
      },
      End: () => {
        focusRow(rows.length - 1);
      },
      ArrowRight: () => {
        if (row.children.length > 0 && !open) toggle(row);
      },
      ArrowLeft: () => {
        if (open) toggle(row);
        else focusRow(parentIndex);
      },
      Enter: toggleOwn,
      " ": toggleOwn,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  };

  const leadSpacer = (row: Row<T>) => {
    if (row.parentKey !== undefined) return <span className={s.childIndent} />;
    if (row.children.length === 0) return expandable && <span className={s.caretSpace} />;
    return (
      <button
        type="button"
        className={s.caret}
        data-caret=""
        tabIndex={-1}
        aria-expanded={expanded.has(row.key)}
        aria-label={expandLabel(row.item, row.children)}
        onClick={() => {
          setChosenKey(row.key);
          toggle(row);
        }}
      >
        {caretIcon}
      </button>
    );
  };

  return (
    <div ref={frameRef} className={cx(s.frame, className)}>
      <div ref={scrollerRef} className={cx(s.scroller, rows.length > stickyHeaderRows && s.tall)}>
        <table className={cx(t.text, s.table)}>
          {hasContent(caption) && <caption>{caption}</caption>}
          <thead>
            <tr>
              {columns.map((column, columnIndex) => (
                <th key={column.id} scope="col">
                  {columnIndex === 0 ? (
                    <div className={s.lead}>
                      {expandable && <span className={s.caretSpace} />}
                      <div>{column.header}</div>
                    </div>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {rows.map((row, index) => (
              <tr
                key={row.key}
                data-row-key={row.key}
                tabIndex={row.key === activeKey ? 0 : -1}
                className={cx(
                  s.row,
                  row.children.length > 0 && s.parent,
                  row.parentKey !== undefined && s.child,
                  row.lastInGroup && s.lastInGroup,
                  expanded.has(row.key) && s.open,
                  row.hiddenUntilExpanded && s.hiddenUntilExpanded,
                )}
                onFocus={() => {
                  setChosenKey(row.key);
                }}
                onKeyDown={(event) => {
                  onKeyDown(event, row, index);
                }}
              >
                {columns.map((column, columnIndex) => (
                  <td key={column.id} data-label={cardLabel(column)}>
                    {columnIndex === 0 ? (
                      <div className={s.lead}>
                        {leadSpacer(row)}
                        <div>{column.cell(row.item)}</div>
                      </div>
                    ) : (
                      column.cell(row.item)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {expandable && (
        <div className={s.announcer} role="status">
          {announcement}
        </div>
      )}
    </div>
  );
}
