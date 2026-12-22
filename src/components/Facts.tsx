import type { ReactNode } from "react";
import { cx } from "./cx.js";
import s from "./Facts.module.css";
import t from "./text.module.css";

export interface Fact {
  name: string;
  value: ReactNode;
  hidden?: boolean;
}

export function Facts({ facts, className }: { facts: readonly Fact[]; className?: string }) {
  return (
    <dl className={cx(t.text, s.facts, className)}>
      {facts.map((fact, index) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key -- names can repeat, and a pair holds no state to keep when the list changes
        <div key={index} className={s.pair} hidden={fact.hidden}>
          <dt className={s.name}>{fact.name}</dt>
          <dd className={s.value}>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
