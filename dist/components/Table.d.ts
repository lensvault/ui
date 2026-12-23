import { type ReactNode } from "react";
export interface TableColumn<T> {
    id: string;
    header: ReactNode;
    label?: string;
    cell: (item: T, expandButton?: ReactNode) => ReactNode;
}
export interface TableProps<T> {
    items: readonly T[];
    rowKey: (item: T) => string;
    columns: readonly TableColumn<T>[];
    caption?: ReactNode;
    stickyHeader?: boolean;
    className?: string;
    childItems?: (item: T) => readonly T[];
    expandLabel?: (item: T, children: readonly T[]) => string;
    expandFrom?: "start" | "cell";
    expandedKeys?: ReadonlySet<string> | undefined;
    onExpandedChange?: ((keys: ReadonlySet<string>) => void) | undefined;
}
export declare function Table<T>({ items, rowKey, columns, caption, stickyHeader, className, childItems, expandLabel, expandFrom, expandedKeys, onExpandedChange, }: TableProps<T>): import("react").JSX.Element;
