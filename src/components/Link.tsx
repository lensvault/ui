import type { AnchorHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx.js";
import { isExternalHref } from "./is-external-href.js";
import s from "./Link.module.css";

export const linkClassName = s.link ?? "";
export const quietLinkClassName = s.quiet ?? "";

export type LinkVariant = "normal" | "quiet";

const variantClass: Record<LinkVariant, string> = {
  normal: linkClassName,
  quiet: quietLinkClassName,
};

export type LinkProps = { href: string; variant?: LinkVariant; children: ReactNode } & Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "href" | "children"
>;

export function Link({ href, variant = "normal", className, children, ...rest }: LinkProps) {
  const external = isExternalHref(href);
  return (
    <a
      href={href}
      className={cx(variantClass[variant], className)}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}
