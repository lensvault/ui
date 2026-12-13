import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cx } from "./cx.js";
import s from "./Tooltip.module.css";

const windowMarginPx = 16;
const gapPx = 6;

interface Box {
  widthPx: number;
  heightPx: number;
}

export function placeTip(
  anchor: Pick<DOMRect, "top" | "bottom" | "left" | "width">,
  tip: Box,
  view: Box,
): { topPx: number; leftPx: number } {
  const centredLeftPx = anchor.left + anchor.width / 2 - tip.widthPx / 2;
  const leftPx = Math.max(
    windowMarginPx,
    Math.min(centredLeftPx, view.widthPx - windowMarginPx - tip.widthPx),
  );
  const belowPx = anchor.bottom + gapPx;
  const fitsBelow = belowPx + tip.heightPx <= view.heightPx - windowMarginPx;
  return { topPx: fitsBelow ? belowPx : anchor.top - gapPx - tip.heightPx, leftPx };
}

const subscribeToNothing = () => () => undefined;

export function useHydrated() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const canUsePopover = () => Object.hasOwn(HTMLElement.prototype, "showPopover");

const isFocusVisible = (element: Element) =>
  !CSS.supports("selector(:focus-visible)") || element.matches(":focus-visible");

export function Tooltip({
  label,
  reason,
  reasonId,
  className,
  children,
}: {
  label: string | undefined;
  reason: string | undefined;
  reasonId: string;
  className: string | undefined;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const hydrated = useHydrated();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const hasTip = label !== undefined || reason !== undefined;
  const shown = hasTip && (hovered || focused) && !dismissed;

  useEffect(() => {
    if (!shown) return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setDismissed(true);
    };
    document.addEventListener("keydown", dismissOnEscape, true);
    return () => {
      document.removeEventListener("keydown", dismissOnEscape, true);
    };
  }, [shown]);

  useClientLayoutEffect(() => {
    const wrap = wrapRef.current;
    const tip = tipRef.current;
    if (!shown || !wrap || !tip) return;
    const inTopLayer = canUsePopover();
    if (inTopLayer) tip.showPopover();
    const place = () => {
      const { topPx, leftPx } = placeTip(
        wrap.getBoundingClientRect(),
        { widthPx: tip.offsetWidth, heightPx: tip.offsetHeight },
        { widthPx: document.documentElement.clientWidth, heightPx: window.innerHeight },
      );
      tip.style.top = `${String(topPx)}px`;
      tip.style.left = `${String(leftPx)}px`;
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      if (inTopLayer && tip.matches(":popover-open")) tip.hidePopover();
    };
  }, [shown]);

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- only watches hover and focus around the control inside, so the tip stays while the pointer is over it
    <span
      ref={wrapRef}
      className={cx(s.wrap, className)}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
      onFocus={(event) => {
        setFocused(isFocusVisible(event.target));
      }}
      onBlur={() => {
        setFocused(false);
        setDismissed(false);
      }}
    >
      {children}
      {hasTip && (
        <span
          ref={tipRef}
          popover={hydrated ? "manual" : undefined}
          className={cx(s.tip, reason !== undefined && s.withReason, shown && s.shown)}
        >
          {label !== undefined && (
            <span aria-hidden="true" className={s.label}>
              {label}
            </span>
          )}
          {reason !== undefined && <span id={reasonId}>{reason}</span>}
        </span>
      )}
    </span>
  );
}
