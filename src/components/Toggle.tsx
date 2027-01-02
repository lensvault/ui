import { type ReactNode, useId } from "react";
import { cx } from "./cx.js";
import { useFieldControlIds } from "./field-control.js";
import t from "./text.module.css";
import s from "./Toggle.module.css";
import { checkReason, Tooltip, useHydrated } from "./Tooltip.js";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  disabledReason?: string;
  children: ReactNode;
  id?: string;
  "aria-describedby"?: string;
}

export function Toggle({
  checked,
  onChange,
  disabled = false,
  disabledReason,
  children,
  id,
  "aria-describedby": describedBy,
}: ToggleProps) {
  const reasonId = useId();
  const hydrated = useHydrated();
  checkReason("Toggle", disabledReason);
  const reason = disabled && disabledReason ? disabledReason : undefined;
  const focusable = reason !== undefined && hydrated;
  const ids = useFieldControlIds({
    id,
    "aria-describedby": cx(describedBy, reason !== undefined && reasonId),
  });
  return (
    <Tooltip reason={reason} reasonId={reasonId}>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- only keeps focus on the switch, so a tap on the label leaves the reason showing */}
      <label
        className={cx(t.text, s.toggle)}
        onMouseDown={(event) => {
          if (reason !== undefined) event.preventDefault();
        }}
      >
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled && !focusable}
          aria-disabled={focusable ? true : undefined}
          {...ids}
          onChange={(event) => {
            if (!disabled) onChange(event.target.checked);
          }}
        />
        <span>{children}</span>
      </label>
    </Tooltip>
  );
}
