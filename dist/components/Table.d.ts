import { type ReactNode } from "react";
export interface TableColumn<T> {
    id: string;
    header: ReactNode;
    label?: string;
    cell: (item: T) => ReactNode;
}
export interface TableProps<T> {
    items: readonly T[];
    rowKey: (item: T) => string;
    columns: readonly TableColumn<T>[];
    caption?: ReactNode;
    className?: string;
    childItems?: (item: T) => readonly T[];
    expandLabel?: (item: T, children: readonly T[]) => string;
    scroll?: "box" | "page";
}
export declare function Table<T>({ items, rowKey, columns, caption, className, childItems, expandLabel, scroll, }: TableProps<T>): import("react").JSX.Element;
