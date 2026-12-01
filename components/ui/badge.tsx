import * as React from "react";

import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "soft";

const badgeVariantClasses: Record<BadgeVariant, string> = {
  default:
    "border-transparent bg-primary text-primary-foreground [a&]:hover:bg-(--daldal-primary-hover)",
  secondary:
    "border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-accent",
  destructive:
    "border-transparent bg-destructive text-destructive-foreground focus-visible:ring-destructive/20",
  outline:
    "border-border bg-background text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
  soft: "border-(--daldal-border) bg-(--daldal-surface-soft) text-(--daldal-text-soft)",
};

export function badgeVariants({
  variant = "default",
  className,
}: {
  variant?: BadgeVariant;
  className?: string;
} = {}) {
  return cn(
    "inline-flex w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>svg]:pointer-events-none [&>svg]:size-3",
    badgeVariantClasses[variant],
    className,
  );
}

export interface BadgeProps extends React.ComponentProps<"span"> {
  variant?: BadgeVariant;
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={badgeVariants({ variant, className })}
      {...props}
    />
  );
}

export { Badge };
