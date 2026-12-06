import type { AnchorHTMLAttributes, ReactNode } from "react";
export declare const linkClassName: string;
export declare const quietLinkClassName: string;
export type LinkVariant = "normal" | "quiet";
export type LinkProps = {
    href: string;
    variant?: LinkVariant;
    children: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children">;
export declare function Link({ href, variant, className, children, ...rest }: LinkProps): import("react").JSX.Element;
