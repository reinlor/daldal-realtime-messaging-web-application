import * as React from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "default"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
  | "link";

export type ButtonSize =
  | "default"
  | "sm"
  | "lg"
  | "icon"
  | "icon-sm"
  | "icon-lg";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground border border-primary shadow-xs hover:bg-(--daldal-primary-hover) hover:border-(--daldal-primary-hover) active:bg-(--daldal-primary-active)",
  default:
    "bg-primary text-primary-foreground border border-primary shadow-xs hover:bg-(--daldal-primary-hover) hover:border-(--daldal-primary-hover) active:bg-(--daldal-primary-active)",
  secondary:
    "bg-card text-card-foreground border border-border shadow-xs hover:bg-accent hover:text-accent-foreground",
  outline:
    "bg-background text-foreground border border-border shadow-xs hover:bg-accent hover:text-accent-foreground",
  ghost:
    "bg-transparent text-(--daldal-text-soft) border border-transparent hover:bg-accent hover:text-foreground",
  destructive:
    "bg-destructive text-destructive-foreground border border-destructive shadow-xs hover:opacity-90 focus-visible:ring-destructive/40",
  link: "bg-transparent border border-transparent text-foreground underline-offset-4 hover:underline",
};

const sizeStyles: Record<ButtonSize, string> = {
  default: "min-h-10 rounded-xl px-4 py-2.5 text-sm",
  sm: "min-h-9 rounded-lg px-3 py-2 text-xs",
  lg: "min-h-11 rounded-xl px-5 py-3 text-sm",
  icon: "h-10 w-10 rounded-xl p-0",
  "icon-sm": "h-8 w-8 rounded-lg p-0",
  "icon-lg": "h-11 w-11 rounded-xl p-0",
};

export function buttonVariants({
  variant = "primary",
  size = "default",
  iconOnly = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  className?: string;
} = {}) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 ease-out outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.99] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55",
    iconOnly ? "gap-0" : "gap-2",
    variantStyles[variant],
    sizeStyles[size],
    className,
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconOnly?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size,
      loading = false,
      iconOnly = false,
      leftIcon,
      rightIcon,
      className,
      children,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    const resolvedSize: ButtonSize = size ?? (iconOnly ? "icon" : "default");

    return (
      <button
        ref={ref}
        data-slot="button"
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={buttonVariants({
          variant,
          size: resolvedSize,
          iconOnly,
          className,
        })}
        {...props}
      >
        {loading ? (
          <Loader2
            className="size-4 shrink-0 animate-spin"
            aria-label="Loading"
          />
        ) : leftIcon ? (
          <span className="inline-flex shrink-0 items-center justify-center">
            {leftIcon}
          </span>
        ) : null}

        {children !== undefined && children !== null ? (
          <span className="inline-flex items-center leading-none">
            {children}
          </span>
        ) : null}

        {!loading && rightIcon ? (
          <span className="inline-flex shrink-0 items-center justify-center">
            {rightIcon}
          </span>
        ) : null}
      </button>
    );
  },
);

Button.displayName = "Button";
