import { useId } from "react";
import { cx } from "./cx.js";
import s from "./SegmentedControl.module.css";
import t from "./text.module.css";

export interface SegmentedControlOption<Value extends string> {
  value: Value;
  label: string;
}

export interface SegmentedControlProps<Value extends string> {
  label: string;
  options: readonly SegmentedControlOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  name?: string;
  className?: string;
}

export function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  onChange,
  name,
  className,
}: SegmentedControlProps<Value>) {
  const groupId = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cx(t.text, s.group, className)}>
      {options.map((option) => (
        <label key={option.value} className={s.option}>
          <input
            type="radio"
            name={name ?? groupId}
            value={option.value}
            checked={option.value === value}
            onChange={() => {
              onChange(option.value);
            }}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}
