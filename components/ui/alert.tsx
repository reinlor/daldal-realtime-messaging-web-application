import * as React from "react";

import { cn } from "@/lib/utils";

export type AlertVariant = "default" | "destructive" | "success";

const alertVariantClasses: Record<AlertVariant, string> = {
  default: "border-border bg-card text-card-foreground",
  destructive:
    "border-destructive/30 bg-(--daldal-error-soft) text-destructive [&>svg]:text-destructive",
  success:
    "border-(--daldal-success)/30 bg-(--daldal-success)/10 text-(--daldal-success) [&>svg]:text-(--daldal-success)",
};

export interface AlertProps extends React.ComponentProps<"div"> {
  variant?: AlertVariant;
}

function Alert({ className, variant = "default", ...props }: AlertProps) {
  return (
    <div
      data-slot="alert"
      className={cn(
        "relative grid w-full min-w-0 grid-cols-[0_1fr] items-start gap-y-0.5 rounded-xl border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5",
        alertVariantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "col-start-2 line-clamp-1 min-h-4 min-w-0 font-semibold tracking-tight",
        className,
      )}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "col-start-2 grid min-w-0 justify-items-start gap-1 text-sm break-words [overflow-wrap:anywhere] [&_p]:leading-relaxed",
        className,
      )}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription };
