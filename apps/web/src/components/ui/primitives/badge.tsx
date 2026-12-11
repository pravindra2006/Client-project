import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "champagne"
  | "indigo"
  | "locked"
  | "success"
  | "outline"
  | "soft";

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  default: "bg-champagne-soft text-charcoal border-border-subtle",
  champagne: "bg-champagne text-surface border-champagne",
  indigo: "bg-indigo text-surface border-indigo",
  locked: "bg-locked-soft text-locked border-locked/30",
  success: "bg-success-soft text-success border-success/30",
  outline: "bg-surface text-charcoal border-border-strong",
  soft: "bg-indigo-soft text-indigo border-indigo/15",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        BADGE_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
