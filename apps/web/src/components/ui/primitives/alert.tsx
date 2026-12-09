import * as React from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertVariant = "error" | "success" | "info";

const ALERT_STYLES: Record<AlertVariant, string> = {
  error: "border-locked/30 bg-locked-soft text-locked",
  success: "border-success/30 bg-success-soft text-success",
  info: "border-border-subtle bg-champagne-soft text-charcoal",
};

const ALERT_ICONS: Record<AlertVariant, React.ReactNode> = {
  error: <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
  success: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  info: <Info className="h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />,
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "fade-up flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-2xs",
        ALERT_STYLES[variant],
        className,
      )}
    >
      <span className="mt-0.5">{ALERT_ICONS[variant]}</span>
      <div className="min-w-0 flex-1 space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-xs sm:text-sm leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
