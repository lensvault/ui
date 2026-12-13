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
export declare function Button(props: ButtonProps): import("react").JSX.Element;
export {};
