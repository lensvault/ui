import { type ReactNode, useEffect, useState } from "react";
import { cx } from "./cx.js";
import s from "./Tooltip.module.css";

export function Tooltip({ tip, children }: { tip: ReactNode; children: ReactNode }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const active = hovered || focused;

  useEffect(() => {
    if (!active) return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [active]);

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- only watches hover and focus around the control inside, so the tip stays while the pointer is over it
    <span
      className={s.wrap}
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
      onFocus={(event) => {
        setFocused(event.target.matches(":focus-visible"));
      }}
      onBlur={() => {
        setFocused(false);
        setDismissed(false);
      }}
    >
      {children}
      <span className={cx(s.tip, active && !dismissed && s.shown)}>{tip}</span>
    </span>
  );
}
