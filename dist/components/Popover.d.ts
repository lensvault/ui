import { type ReactNode } from "react";
export declare function placePanel(button: Pick<DOMRect, "top" | "bottom" | "left">, panelHeightPx: number, view: {
    readonly widthPx: number;
    readonly heightPx: number;
}): {
    topPx: number;
    leftPx: number;
    maxHeightPx: number;
};
export declare function Popover({ label, children }: {
    label: ReactNode;
    children: ReactNode;
}): import("react").JSX.Element;
