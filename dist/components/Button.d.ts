import { type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from "react";
export type ButtonVariant = "primary" | "normal" | "link" | "icon";
type ButtonKindProps = {
    variant?: "primary" | "normal" | "link";
    label?: undefined;
} | {
    variant: "icon";
    label: string;
};
type ButtonStateProps = {
    children?: ReactNode;
} & ({
    disabled?: false;
    disabledReason?: string;
} | {
    disabled: true;
    disabledReason: string;
});
type ButtonAsButtonProps = ButtonStateProps & {
    href?: undefined;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled" | "children">;
type ButtonAsLinkProps = ButtonStateProps & {
    href: string;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children">;
export type ButtonProps = ButtonKindProps & (ButtonAsButtonProps | ButtonAsLinkProps);
export declare function Button(props: ButtonProps): string | number | bigint | boolean | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | import("react").JSX.Element | null | undefined;
export {};
