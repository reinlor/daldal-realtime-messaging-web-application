import * as React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  iconOnly?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-(--daldal-primary) text-(--daldal-text) border border-(--daldal-primary) shadow-sm hover:bg-(--daldal-primary-hover) active:bg-(--daldal-primary-active) focus-visible:ring-(--daldal-primary)",
  secondary:
    "bg-(--daldal-surface) text-(--daldal-text) border border-(--daldal-border) shadow-sm hover:bg-(--daldal-surface-soft-2) focus-visible:ring-(--daldal-primary)",
  ghost:
    "bg-transparent text-(--daldal-text-soft) hover:bg-(--daldal-surface-soft-2) focus-visible:ring-(--daldal-primary)",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      loading = false,
      iconOnly = false,
      leftIcon,
      rightIcon,
      className = "",
      children,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={`inline-flex min-h-11 items-center justify-center cursor-pointer ${iconOnly ? "gap-0" : "gap-2"} rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-200 ease-out focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${variantStyles[variant]} ${className}`}
        {...props}
      >
        {loading ? (
          <span
            className="inline-flex h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-label="Loading"
          />
        ) : (
          <span className="shrink-0">{leftIcon}</span>
        )}

        <span className="leading-none">{children}</span>

        {!loading && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  },
);

Button.displayName = "Button";
