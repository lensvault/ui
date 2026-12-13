import { type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode, useId } from "react";
import s from "./Button.module.css";
import { cx } from "./cx.js";
import { isExternalHref } from "./is-external-href.js";
import { Tooltip } from "./Tooltip.js";

export type ButtonVariant = "primary" | "normal" | "link" | "icon";

const variantClass: Record<ButtonVariant, string | undefined> = {
  primary: s.primary,
  normal: s.normal,
  link: s.link,
  icon: s.icon,
};

type ButtonKindProps =
  | { variant?: "primary" | "normal" | "link"; label?: undefined }
  | { variant: "icon"; label: string };

type ButtonStateProps = { children?: ReactNode } & (
  { disabled?: false; disabledReason?: string } | { disabled: true; disabledReason: string }
);

type ButtonAsButtonProps = ButtonStateProps & { href?: undefined } & Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "disabled" | "children"
  >;

type ButtonAsLinkProps = ButtonStateProps & { href: string } & Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    "href" | "children"
  >;

export type ButtonProps = ButtonKindProps & (ButtonAsButtonProps | ButtonAsLinkProps);

interface Look {
  variant: ButtonVariant;
  label: string | undefined;
  reason: string | undefined;
  className: string | undefined;
  ariaLabel: string | undefined;
  describedBy: string | undefined;
}

function lookOf(
  { variant, label, reason, className, ariaLabel, describedBy }: Look,
  reasonId: string,
) {
  return {
    className: cx(s.button, variantClass[variant], className),
    "aria-label": label ?? ariaLabel,
    "aria-describedby": cx(describedBy, reason !== undefined && reasonId) || undefined,
  };
}

function withTip(
  control: ReactNode,
  label: string | undefined,
  reason: string | undefined,
  reasonId: string,
) {
  if (label === undefined && reason === undefined) return control;
  return (
    <Tooltip
      tip={
        <>
          {label !== undefined && <span aria-hidden="true">{label}</span>}
          {label !== undefined && reason !== undefined && <br />}
          {reason !== undefined && <span aria-hidden="true">{reason}</span>}
        </>
      }
    >
      {control}
      {reason !== undefined && (
        <span id={reasonId} className={s.reason}>
          {reason}
        </span>
      )}
    </Tooltip>
  );
}

export function Button(props: ButtonProps) {
  const reasonId = useId();
  if (props.href !== undefined) {
    const {
      variant = "normal",
      label,
      disabled = false,
      disabledReason,
      href,
      className,
      children,
      "aria-label": ariaLabel,
      "aria-describedby": describedBy,
      ...rest
    } = props;
    const reason = disabled ? disabledReason : undefined;
    const look = lookOf({ variant, label, reason, className, ariaLabel, describedBy }, reasonId);
    const control = disabled ? (
      <span role="link" aria-disabled="true" tabIndex={0} title={rest.title} id={rest.id} {...look}>
        {children}
      </span>
    ) : (
      <a
        href={href}
        {...(isExternalHref(href) ? { target: "_blank", rel: "noreferrer" } : {})}
        {...rest}
        {...look}
      >
        {children}
      </a>
    );
    return withTip(control, label, reason, reasonId);
  }
  const {
    variant = "normal",
    label,
    disabled = false,
    disabledReason,
    className,
    children,
    onClick,
    "aria-label": ariaLabel,
    "aria-describedby": describedBy,
    ...rest
  } = props;
  const reason = disabled ? disabledReason : undefined;
  const look = lookOf({ variant, label, reason, className, ariaLabel, describedBy }, reasonId);
  const control = (
    <button
      type="button"
      {...rest}
      {...look}
      aria-disabled={disabled ? true : undefined}
      onClick={(event) => {
        if (disabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {children}
    </button>
  );
  return withTip(control, label, reason, reasonId);
}
