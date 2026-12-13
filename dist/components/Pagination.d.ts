export interface PaginationNoScriptLinks {
    newerHref?: string;
    olderHref?: string;
}
export interface PaginationProps {
    pageCount: number;
    currentPage: number;
    hasMore: boolean;
    onChange: (page: number) => void;
    onLoadMore: () => boolean | Promise<boolean>;
    label?: string;
    noScript?: PaginationNoScriptLinks;
    className?: string;
}
export declare function Pagination({ pageCount, currentPage, hasMore, onChange, onLoadMore, label, noScript, className, }: PaginationProps): import("react").JSX.Element;
