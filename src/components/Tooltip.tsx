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
  const abovePx = Math.max(windowMarginPx, anchor.top - gapPx - tip.heightPx);
  return { topPx: fitsBelow ? belowPx : abovePx, leftPx };
}

const subscribeToNothing = () => () => undefined;

export function useHydrated() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

export function checkReason(component: string, disabledReason: string | undefined) {
  if (disabledReason === "" && process.env.NODE_ENV !== "production") {
    throw new Error(
      `${component}: disabledReason is an empty string. Say why the control is disabled, or leave disabledReason out.`,
    );
  }
}

const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const canUsePopover = () => Object.hasOwn(HTMLElement.prototype, "showPopover");

const isFocusVisible = (element: Element) =>
  !CSS.supports("selector(:focus-visible)") || element.matches(":focus-visible");

export function Tooltip({
  label,
  reason,
  reasonId,
  children,
}: {
  label?: string | undefined;
  reason: string | undefined;
  reasonId: string;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const hydrated = useHydrated();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const hasTip = label !== undefined || reason !== undefined;
  const shown = hasTip && (hovered || focused || (tapped && reason !== undefined)) && !dismissed;

  useEffect(() => {
    if (!shown) return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    document.addEventListener("keydown", dismissOnEscape, true);
    return () => {
      document.removeEventListener("keydown", dismissOnEscape, true);
    };
  }, [shown]);

  useEffect(() => {
    if (!tapped) return;
    const dismissOnOutsideTap = (event: PointerEvent) => {
      if (event.target instanceof Node && wrapRef.current?.contains(event.target)) return;
      setTapped(false);
    };
    document.addEventListener("pointerdown", dismissOnOutsideTap, true);
    return () => {
      document.removeEventListener("pointerdown", dismissOnOutsideTap, true);
    };
  }, [tapped]);

  useClientLayoutEffect(() => {
    const control = wrapRef.current?.firstElementChild;
    const tip = tipRef.current;
    if (!shown || !control || !tip) return;
    const inTopLayer = canUsePopover();
    if (inTopLayer) tip.showPopover();
    const place = () => {
      const { topPx, leftPx } = placeTip(
        control.getBoundingClientRect(),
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
  }, [shown, label, reason]);

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- only watches hover, taps and focus around the control inside, so the tip stays while the pointer is over it
    <span
      ref={wrapRef}
      className={s.wrap}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerDown={(event) => {
        if (reason !== undefined && event.pointerType !== "mouse") {
          setTapped(true);
          setDismissed(false);
        }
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
        setTapped(false);
        setDismissed(false);
      }}
    >
      {children}
      {reason !== undefined && (
        <span id={reasonId} className={s.reason}>
          {reason}
        </span>
      )}
      {hasTip && (
        <span
          ref={tipRef}
          popover={hydrated ? "manual" : undefined}
          className={cx(s.tip, shown && s.shown)}
        >
          {label !== undefined && (
            <span aria-hidden="true" className={s.label}>
              {label}
            </span>
          )}
          {reason !== undefined && <span aria-hidden="true">{reason}</span>}
        </span>
      )}
    </span>
  );
}
