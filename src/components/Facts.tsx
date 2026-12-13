import type { ReactNode } from "react";
import { cx } from "./cx.js";
import s from "./Facts.module.css";
import t from "./text.module.css";

export interface Fact {
  name: string;
  value: ReactNode;
}

export function Facts({ facts, className }: { facts: readonly Fact[]; className?: string }) {
  return (
    <dl className={cx(t.text, s.facts, className)}>
      {facts.map((fact) => (
        <div key={fact.name}>
          <dt className={s.name}>{fact.name}</dt>
          <dd className={s.value}>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
