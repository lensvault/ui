import {
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cx } from "./cx.js";
import { linkClassName } from "./Link.js";
import s from "./Popover.module.css";
import t from "./text.module.css";

const windowMarginPx = 16;
const maxWidthPx = 380;
const gapPx = 6;

const panelWidthPx = (windowWidthPx: number) =>
  Math.min(maxWidthPx, windowWidthPx - 2 * windowMarginPx);

const canUsePopover = () => Object.hasOwn(HTMLElement.prototype, "showPopover");

// Below its button, or above when only that has room; where neither has, the roomier side, scrolling.
export function placePanel(
  button: Pick<DOMRect, "top" | "bottom" | "left">,
  panelHeightPx: number,
  view: { readonly widthPx: number; readonly heightPx: number },
): { topPx: number; leftPx: number; maxHeightPx: number } {
  const belowPx = view.heightPx - windowMarginPx - (button.bottom + gapPx);
  const abovePx = button.top - gapPx - windowMarginPx;
  const goesBelow = panelHeightPx <= belowPx || belowPx >= abovePx;
  const maxHeightPx = Math.max(goesBelow ? belowPx : abovePx, 0);
  return {
    topPx: goesBelow
      ? button.bottom + gapPx
      : button.top - gapPx - Math.min(panelHeightPx, maxHeightPx),
    leftPx: Math.max(
      windowMarginPx,
      Math.min(button.left, view.widthPx - windowMarginPx - panelWidthPx(view.widthPx)),
    ),
    maxHeightPx,
  };
}

// Apart from Popover so that it only ever renders in a browser, where a layout effect can measure it.
function Panel({
  id,
  buttonRef,
  children,
}: {
  id: string;
  buttonRef: RefObject<HTMLButtonElement | null>;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const content = contentRef.current;
    const button = buttonRef.current;
    if (!panel || !content || !button) return;
    const inTopLayer = canUsePopover();
    if (inTopLayer) panel.showPopover();
    const place = () => {
      const view = {
        widthPx: document.documentElement.clientWidth,
        heightPx: window.innerHeight,
      };
      panel.style.maxWidth = `${String(panelWidthPx(view.widthPx))}px`;
      const borderPx = panel.offsetHeight - panel.clientHeight;
      const { topPx, leftPx, maxHeightPx } = placePanel(
        button.getBoundingClientRect(),
        panel.scrollHeight + borderPx,
        view,
      );
      panel.style.top = `${String(topPx)}px`;
      panel.style.left = `${String(leftPx)}px`;
      panel.style.maxHeight = `${String(maxHeightPx)}px`;
    };
    place();
    // The content, not the panel, as placing the panel changes the panel's own height.
    const observer = new ResizeObserver(place);
    observer.observe(content);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      if (inTopLayer) panel.hidePopover();
    };
  }, [buttonRef]);

  return (
    <div
      ref={panelRef}
      id={id}
      popover={canUsePopover() ? "manual" : undefined}
      role="dialog"
      aria-labelledby={`${id}-button`}
      className={s.panel}
    >
      <div ref={contentRef} className={s.content}>
        {children}
      </div>
    </div>
  );
}

export function Popover({ label, children }: { label: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!open || !wrap) return;
    // Not something around it, such as a table's row, which a press on the panel's text can focus.
    const isBeside = ({ target }: Event) =>
      target instanceof Node && !wrap.contains(target) && !target.contains(wrap);
    const closeOnPressOutside = ({ target }: Event) => {
      if (target instanceof Node && !wrap.contains(target)) setOpen(false);
    };
    const closeOnFocusBeside = (event: FocusEvent) => {
      if (isBeside(event)) setOpen(false);
    };
    // Taken before anything else sees it, so a dialog around the popover stays open.
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || isBeside(event)) return;
      event.preventDefault();
      event.stopPropagation();
      buttonRef.current?.focus({ preventScroll: true });
      setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnPressOutside);
    document.addEventListener("focusin", closeOnFocusBeside);
    document.addEventListener("keydown", closeOnEscape, true);
    return () => {
      document.removeEventListener("pointerdown", closeOnPressOutside);
      document.removeEventListener("focusin", closeOnFocusBeside);
      document.removeEventListener("keydown", closeOnEscape, true);
    };
  }, [open]);

  return (
    <span ref={wrapRef} className={cx(t.text, s.wrap)}>
      <button
        ref={buttonRef}
        id={`${id}-button`}
        type="button"
        className={cx(linkClassName, s.button)}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          setOpen(!open);
        }}
      >
        {label}
      </button>
      {open && (
        <Panel id={id} buttonRef={buttonRef}>
          {children}
        </Panel>
      )}
    </span>
  );
}
