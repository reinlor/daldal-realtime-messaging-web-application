import * as React from "react";

export interface InputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "size"
> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      id,
      type = "text",
      className = "",
      placeholder,
      required,
      ...props
    },
    ref,
  ) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
    const hasError = Boolean(error);

    return (
      <div className="w-full">
        {label ? (
          <label
            htmlFor={inputId}
            className="mb-2 block text-sm font-semibold text-(--daldal-text-soft)"
          >
            {label}
            {required ? (
              <span className="ml-1 text-(--daldal-error)">*</span>
            ) : null}
          </label>
        ) : null}

        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={type}
            placeholder={placeholder}
            aria-invalid={hasError}
            aria-describedby={
              error
                ? `${inputId}-error`
                : helperText
                  ? `${inputId}-helper`
                  : undefined
            }
            className={`w-full rounded-2xl border bg-(--daldal-input-bg) px-4 py-3 text-sm text-(--daldal-text) shadow-sm outline-none transition duration-200 placeholder:text-(--daldal-text-muted) focus:ring-4 ${
              hasError
                ? "border-(--daldal-error) focus:border-(--daldal-error) focus:ring-(--daldal-error-soft)"
                : "border-(--daldal-border) focus:border-(--daldal-primary-active) focus:ring-(--daldal-primary)"
            } ${className}`}
            {...props}
          />
        </div>

        {error ? (
          <p
            id={`${inputId}-error`}
            className="mt-2 text-sm font-medium text-(--daldal-error)"
          >
            {error}
          </p>
        ) : null}

        {!error && helperText ? (
          <p
            id={`${inputId}-helper`}
            className="mt-2 text-xs text-(--daldal-text-muted)"
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";
