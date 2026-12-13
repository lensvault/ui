import type { ReactNode } from "react";
export interface Fact {
    name: string;
    value: ReactNode;
}
export declare function Facts({ facts, className }: {
    facts: readonly Fact[];
    className?: string;
}): import("react").JSX.Element;
