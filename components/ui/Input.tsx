import * as React from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  error?: string;
  helperText?: string;
  startIcon?: React.ReactNode;
  endAdornment?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      startIcon,
      endAdornment,
      id,
      type = "text",
      className,
      placeholder,
      required,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId =
      id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : generatedId);
    const hasError = Boolean(error);
    const customClass = className ?? "";
    const hasHeightOverride = /(?:^|\s)h-\S+/.test(customClass);
    const hasPaddingXOverride = /(?:^|\s)p[x]?-\S+/.test(customClass);
    const hasRadiusOverride = /(?:^|\s)rounded(?:-\S+)?(?:\s|$)/.test(customClass);

    const inputElement = (
      <input
        ref={ref}
        data-slot="input"
        id={inputId}
        type={type}
        placeholder={placeholder}
        required={required}
        aria-invalid={hasError || undefined}
        aria-describedby={
          error
            ? `${inputId}-error`
            : helperText
              ? `${inputId}-helper`
              : undefined
        }
        className={cn(
          "flex w-full min-w-0 border bg-(--daldal-input-bg) py-2 text-sm text-foreground shadow-xs transition-[color,box-shadow,border-color] outline-none file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          !hasHeightOverride && "h-11",
          !hasPaddingXOverride && "px-3.5",
          !hasRadiusOverride && "rounded-xl",
          hasError
            ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25"
            : "border-input focus-visible:border-ring focus-visible:ring-ring/35",
          startIcon ? "pl-10" : null,
          endAdornment ? "pr-10" : null,
          className,
        )}
        {...props}
      />
    );

    const control =
      startIcon || endAdornment ? (
        <div className="relative flex w-full min-w-0 items-center">
          {startIcon ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 inline-flex items-center text-muted-foreground [&>svg]:size-4"
            >
              {startIcon}
            </span>
          ) : null}
          {inputElement}
          {endAdornment ? (
            <div className="absolute right-2.5 flex items-center">
              {endAdornment}
            </div>
          ) : null}
        </div>
      ) : (
        inputElement
      );

    if (!label && !error && !helperText) {
      return control;
    }

    return (
      <div className="grid w-full min-w-0 gap-1.5">
        {label ? (
          <Label htmlFor={inputId} className="text-(--daldal-text-soft)">
            <span>{label}</span>
            {required ? (
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            ) : null}
          </Label>
        ) : null}

        {control}

        {error ? (
          <p
            id={`${inputId}-error`}
            className="text-xs font-medium text-destructive"
          >
            {error}
          </p>
        ) : null}

        {!error && helperText ? (
          <p
            id={`${inputId}-helper`}
            className="text-xs text-muted-foreground"
          >
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";
