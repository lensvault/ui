import {
  useEffect,
  useId,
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
  cell: (item: T, expandButton?: ReactNode) => ReactNode;
}

export interface TableProps<T> {
  items: readonly T[];
  rowKey: (item: T) => string;
  columns: readonly TableColumn<T>[];
  caption?: ReactNode;
  stickyHeader?: boolean;
  className?: string;
  childItems?: (item: T) => readonly T[];
  expandLabel?: (item: T, children: readonly T[]) => string;
  expandFrom?: "start" | "cell";
  expandedKeys?: ReadonlySet<string> | undefined;
  onExpandedChange?: ((keys: ReadonlySet<string>) => void) | undefined;
}

interface ToggleRequest {
  key: string;
  open: boolean;
  announcement: string;
}

interface Row<T> {
  item: T;
  key: string;
  parentKey?: string;
  positionInSet: number;
  setSize: number;
  children: readonly T[];
  open: boolean;
  lastInGroup: boolean;
  hiddenUntilExpanded: boolean;
}

const tabbable = [
  "a[href]",
  "area[href]",
  "button",
  'input:not([type="hidden"])',
  "select",
  "textarea",
  "iframe",
  "summary",
  "audio[controls]",
  "video[controls]",
  '[contenteditable]:not([contenteditable="false"])',
  "[tabindex]",
].join(", ");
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
  countRows(children.length).replace(" ", " more ");

const cardLabel = <T,>(column: TableColumn<T>) =>
  column.label ?? (typeof column.header === "string" ? column.header : undefined);

const caretIcon = (
  <svg viewBox="0 0 14 14" aria-hidden="true">
    <path d="M5 1.5 10.5 7 5 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const rowName = (row: HTMLTableRowElement | undefined) => {
  const cell = row?.cells[0];
  if (!cell) return "";
  const range = cell.ownerDocument.createRange();
  range.selectNodeContents(cell);
  const contents = range.cloneContents();
  contents.querySelector("[data-table-expand]")?.remove();
  return contents.textContent.trim();
};

// Each window has its own Element, so instanceof fails for a table shown in another one.
const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE;

const px = (size: number) => `${String(size)}px`;

function useScroller(stickyHeader: boolean) {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = frameRef.current;
    const scroller = scrollerRef.current;
    if (!frame || !scroller) return;
    const update = () => {
      const { scrollLeft, clientWidth, scrollWidth, clientHeight, offsetWidth, offsetHeight } =
        scroller;
      frame.toggleAttribute("data-cut-start", scrollLeft > 0);
      frame.toggleAttribute("data-cut-end", scrollLeft + clientWidth < scrollWidth - 1);
      frame.toggleAttribute(
        "data-fits",
        stickyHeader && scrollLeft <= 0 && clientWidth >= scrollWidth,
      );
      frame.style.setProperty("--table-box-width", px(clientWidth));
      frame.style.setProperty("--table-scrollbar-width", px(offsetWidth - clientWidth));
      frame.style.setProperty("--table-scrollbar-height", px(offsetHeight - clientHeight));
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
  }, [stickyHeader]);
  return { frameRef, scrollerRef };
}

// Only the active row's controls stay in the tab order, so the table is one tab stop. The cells'
// content is the site's, so its tab order is changed in the DOM, again whenever the DOM changes,
// and restored when the row is active.
function keepOneTabStop(
  body: HTMLTableSectionElement,
  isActive: (key: string | undefined) => boolean,
) {
  for (const row of body.rows) {
    const active = isActive(row.dataset.rowKey);
    for (const control of row.querySelectorAll<HTMLElement>(tabbable)) {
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
  stickyHeader = false,
  className,
  childItems,
  expandLabel = defaultExpandLabel,
  expandFrom = "start",
  expandedKeys,
  onExpandedChange,
}: TableProps<T>) {
  const hydrated = useHydrated();
  const [ownExpanded, setOwnExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const expanded = expandedKeys ?? ownExpanded;
  const [chosenKey, setChosenKey] = useState<string>();
  const [request, setRequest] = useState<ToggleRequest>();
  const [announcement, setAnnouncement] = useState({ count: 0, text: "" });
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const focusedKeyRef = useRef<string>(undefined);
  const { frameRef, scrollerRef } = useScroller(stickyHeader);
  const id = useId();
  const hintId = `${id}-hint`;
  const expandLabelId = (positionInSet: number) => `${id}-expand-${String(positionInSet)}`;

  const rows: Row<T>[] = [];
  items.forEach((item, itemIndex) => {
    const key = rowKey(item);
    const children = childItems?.(item) ?? [];
    const open = children.length > 0 && expanded.has(key);
    rows.push({
      item,
      key,
      positionInSet: itemIndex + 1,
      setSize: items.length,
      children,
      open,
      lastInGroup: false,
      hiddenUntilExpanded: false,
    });
    if (hydrated && !open) return;
    children.forEach((child, index) => {
      rows.push({
        item: child,
        key: rowKey(child),
        parentKey: key,
        positionInSet: index + 1,
        setSize: children.length,
        children: [],
        open: false,
        lastInGroup: index === children.length - 1,
        hiddenUntilExpanded: !open,
      });
    });
  });
  // The site can refuse the visitor's change, so it is announced only if this render has made it.
  if (request) {
    setRequest(undefined);
    if (rows.some((row) => row.key === request.key && row.open === request.open)) {
      setAnnouncement({ count: announcement.count + 1, text: request.announcement });
    }
  }
  const expandable = rows.some((row) => row.children.length > 0);
  const caretColumn = expandable && expandFrom === "start";
  const tree = childItems !== undefined && hydrated;
  const visibleRows = rows.filter((row) => !row.hiddenUntilExpanded).length;
  const hint = [
    visibleRows > 1 && "Up and down arrows move between rows.",
    expandable && "Right arrow expands a row, left arrow collapses it.",
  ]
    .filter(Boolean)
    .join(" ");
  const described = tree && hint !== "";
  const isParentOf = (row: Row<T>, key: string | undefined) =>
    row.children.some((child) => rowKey(child) === key);
  const chosenRow =
    rows.find((row) => row.key === chosenKey) ??
    (expandedKeys && rows.find((row) => isParentOf(row, chosenKey)));
  const activeKey = (chosenRow ?? rows[0])?.key;

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    if (!tree) {
      keepOneTabStop(body, () => true);
      return;
    }
    const apply = () => {
      keepOneTabStop(body, (key) => key === activeKey);
      // React runs no onBlur when the control that has the focus is removed from a row.
      const focusedRow = [...body.rows].find((row) => row.dataset.rowKey === focusedKeyRef.current);
      if (focusedRow && !focusedRow.contains(body.ownerDocument.activeElement)) {
        focusedKeyRef.current = undefined;
      }
    };
    apply();
    // The table's own tabindex changes are dropped with takeRecords, so any left are the page's,
    // and its value becomes the one to restore.
    const observer = new MutationObserver((records) => {
      for (const { attributeName, target } of records) {
        if (attributeName === "tabindex" && isElement(target)) {
          target.removeAttribute(originalTabIndex);
        }
      }
      apply();
      observer.takeRecords();
    });
    observer.observe(body, {
      childList: true,
      subtree: true,
      attributeFilter: ["href", "contenteditable", "controls", "type", "tabindex"],
    });
    return () => {
      observer.disconnect();
    };
  }, [activeKey, visibleRows, tree]);

  const focusRow = (index: number, options?: FocusOptions) => {
    const target = rows[index];
    if (!target) return;
    setChosenKey(target.key);
    bodyRef.current?.rows[index]?.focus(options);
  };

  // Closing a row removes the child that holds the focus, and React runs no onBlur for it. The focus
  // may have gone elsewhere since, so it moves to the closed row only if it is nowhere, and without
  // scrolling, as the visitor may have scrolled away.
  useEffect(() => {
    const page = bodyRef.current?.ownerDocument;
    const focusedKey = focusedKeyRef.current;
    if (!page || focusedKey === undefined || rows.some((row) => row.key === focusedKey)) return;
    focusedKeyRef.current = undefined;
    if (page.activeElement && page.activeElement !== page.body) return;
    focusRow(
      rows.findIndex((row) => isParentOf(row, focusedKey)),
      { preventScroll: true },
    );
  });

  const toggle = (row: Row<T>, index: number) => {
    const open = !row.open;
    const next = new Set(expanded);
    if (open) next.add(row.key);
    else next.delete(row.key);
    const rowElement = bodyRef.current?.rows[index];
    if (expandedKeys === undefined) {
      // Moving the focus before the row closes, not in the effect, decides where the page scrolls.
      const focusedKey = rowElement?.ownerDocument.activeElement?.closest("tr")?.dataset.rowKey;
      if (!open && isParentOf(row, focusedKey)) focusRow(index);
      setOwnExpanded(next);
    }
    onExpandedChange?.(next);
    const name = rowName(rowElement);
    const change = `${countRows(row.children.length)} ${open ? "shown" : "hidden"}`;
    setRequest({ key: row.key, open, announcement: `${name}: ${change}` });
  };

  const keyAction = (key: string, row: Row<T>, index: number) => {
    const parentIndex = rows.findIndex((each) => each.key === row.parentKey);
    const moveTo = (target: number) =>
      target >= 0 && target < rows.length && target !== index
        ? () => {
            focusRow(target);
          }
        : undefined;
    const toggleOwn =
      row.children.length > 0
        ? () => {
            toggle(row, index);
          }
        : undefined;
    switch (key) {
      case "ArrowDown":
        return moveTo(index + 1);
      case "ArrowUp":
        return moveTo(index - 1);
      case "Home":
        return moveTo(0);
      case "End":
        return moveTo(rows.length - 1);
      case "ArrowRight":
        return row.open ? undefined : toggleOwn;
      case "ArrowLeft":
        return row.open ? toggleOwn : moveTo(parentIndex);
      case "Enter":
      case " ":
        return toggleOwn;
      default:
        return undefined;
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: Row<T>, index: number) => {
    if (!tree || event.target !== event.currentTarget) return;
    const action = keyAction(event.key, row, index);
    if (!action) return;
    event.preventDefault();
    action();
  };

  const leadSpacer = (row: Row<T>, index: number) => {
    if (!caretColumn) return null;
    if (row.parentKey !== undefined) return <span className={s.childIndent} />;
    if (row.children.length === 0) return <span className={s.caretSpace} />;
    // Mouse only: keyboard and screen reader users expand the focused row, as a treegrid does.
    return (
      <span
        className={s.caret}
        aria-hidden="true"
        title={expandLabel(row.item, row.children)}
        onClick={() => {
          setChosenKey(row.key);
          toggle(row, index);
        }}
      >
        {caretIcon}
      </span>
    );
  };

  const expandButton = (row: Row<T>, index: number) =>
    expandFrom === "cell" && row.children.length > 0 ? (
      <button
        type="button"
        className={s.expandButton}
        aria-expanded={row.open}
        data-table-expand=""
        onClick={() => {
          setChosenKey(row.key);
          toggle(row, index);
        }}
      >
        {expandLabel(row.item, row.children)}
        {caretIcon}
      </button>
    ) : undefined;

  return (
    <div ref={frameRef} className={cx(s.frame, stickyHeader && s.stickyHeader, className)}>
      <div ref={scrollerRef} className={s.scroller}>
        <table
          className={cx(t.text, s.table)}
          role={tree ? "treegrid" : undefined}
          aria-describedby={described ? hintId : undefined}
        >
          {hasContent(caption) && <caption>{caption}</caption>}
          <thead>
            <tr>
              {columns.map((column, columnIndex) => (
                <th key={column.id} scope="col">
                  {columnIndex === 0 ? (
                    <div className={s.lead}>
                      {caretColumn && <span className={s.caretSpace} />}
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
                tabIndex={tree ? (row.key === activeKey ? 0 : -1) : undefined}
                aria-level={tree ? (row.parentKey === undefined ? 1 : 2) : undefined}
                aria-setsize={tree ? row.setSize : undefined}
                aria-posinset={tree ? row.positionInSet : undefined}
                aria-expanded={tree && row.children.length > 0 ? row.open : undefined}
                aria-describedby={
                  tree && caretColumn && row.children.length > 0
                    ? expandLabelId(row.positionInSet)
                    : undefined
                }
                className={cx(
                  s.row,
                  row.children.length > 0 && s.parent,
                  row.parentKey !== undefined && s.child,
                  row.parentKey !== undefined && !caretColumn && s.flushChild,
                  row.lastInGroup && s.lastInGroup,
                  row.open && s.open,
                  row.hiddenUntilExpanded && s.hiddenUntilExpanded,
                )}
                onFocus={() => {
                  setChosenKey(row.key);
                  focusedKeyRef.current = row.key;
                }}
                onBlur={({ currentTarget }) => {
                  // Leaving the window blurs the row too, though it keeps the document's focus.
                  if (!currentTarget.contains(currentTarget.ownerDocument.activeElement)) {
                    focusedKeyRef.current = undefined;
                  }
                }}
                onKeyDown={(event) => {
                  onKeyDown(event, row, index);
                }}
              >
                {columns.map((column, columnIndex) => (
                  <td key={column.id} data-label={cardLabel(column)}>
                    {columnIndex === 0 ? (
                      <div className={s.lead}>
                        {leadSpacer(row, index)}
                        <div>{column.cell(row.item, expandButton(row, index))}</div>
                      </div>
                    ) : (
                      <div>{column.cell(row.item)}</div>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {expandable && (
        <div className={s.visuallyHidden} role="status">
          {/* A new element each time, as a screen reader says nothing if the text stays the same. */}
          {announcement.text && <div key={announcement.count}>{announcement.text}</div>}
        </div>
      )}
      {described && (
        <div hidden>
          <span id={hintId}>{hint}</span>
          {rows.map(
            (row) =>
              caretColumn &&
              row.children.length > 0 && (
                <span key={row.key} id={expandLabelId(row.positionInSet)}>
                  {expandLabel(row.item, row.children)}
                </span>
              ),
          )}
        </div>
      )}
    </div>
  );
}
