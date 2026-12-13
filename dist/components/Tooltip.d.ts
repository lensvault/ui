import { type ReactNode } from "react";
interface Box {
    widthPx: number;
    heightPx: number;
}
export declare function placeTip(anchor: Pick<DOMRect, "top" | "bottom" | "left" | "width">, tip: Box, view: Box): {
    topPx: number;
    leftPx: number;
};
export declare function useHydrated(): boolean;
export declare function Tooltip({ label, reason, className, children, }: {
    label: string | undefined;
    reason: string | undefined;
    className: string | undefined;
    children: ReactNode;
}): import("react").JSX.Element;
export {};
