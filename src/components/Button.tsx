import { type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode, useId } from "react";
import s from "./Button.module.css";
import { cx } from "./cx.js";
import { isExternalHref } from "./is-external-href.js";
import { Tooltip, useHydrated } from "./Tooltip.js";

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

function checkReason(disabledReason: string | undefined) {
  if (disabledReason === "" && process.env.NODE_ENV !== "production") {
    throw new Error(
      "Button: disabledReason is an empty string. Say why the button is disabled, or leave disabledReason out.",
    );
  }
}

function wrapped(control: ReactNode, { label, reason, reasonId }: Wrap) {
  return (
    <Tooltip label={label} reason={reason}>
      {control}
      {reason !== undefined && (
        <span id={reasonId} className={s.reason}>
          {reason}
        </span>
      )}
    </Tooltip>
  );
}

interface Wrap {
  label: string | undefined;
  reason: string | undefined;
  reasonId: string;
}

export function Button(props: ButtonProps) {
  const reasonId = useId();
  const hydrated = useHydrated();
  checkReason(props.disabledReason);
  if (props.href !== undefined) {
    const {
      variant = "normal",
      label,
      disabled = false,
      disabledReason,
      href,
      children,
      className,
      "aria-label": ariaLabel,
      "aria-describedby": describedBy,
      ...rest
    } = props;
    const reason = disabled && disabledReason ? disabledReason : undefined;
    const look = lookOf({ variant, label, reason, className, ariaLabel, describedBy }, reasonId);
    const control = (
      <a
        {...(disabled
          ? {
              role: "link",
              "aria-disabled": true,
              tabIndex: reason === undefined ? undefined : 0,
              id: rest.id,
              title: rest.title,
            }
          : {
              href,
              ...(isExternalHref(href) ? { target: "_blank", rel: "noreferrer" } : {}),
              ...rest,
            })}
        {...look}
      >
        {children}
      </a>
    );
    return wrapped(control, { label, reason, reasonId });
  }
  const {
    variant = "normal",
    label,
    disabled = false,
    disabledReason,
    children,
    className,
    onClick,
    "aria-label": ariaLabel,
    "aria-describedby": describedBy,
    ...rest
  } = props;
  const reason = disabled && disabledReason ? disabledReason : undefined;
  const focusable = reason !== undefined && hydrated;
  const look = lookOf({ variant, label, reason, className, ariaLabel, describedBy }, reasonId);
  const control = (
    <button
      type="button"
      {...rest}
      {...look}
      disabled={disabled && !focusable}
      aria-disabled={focusable ? true : undefined}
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
  return wrapped(control, { label, reason, reasonId });
}
