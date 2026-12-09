import * as React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  tone = "champagne",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  tone?: "champagne" | "indigo";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-4",
        className,
      )}
    >
      <div className="space-y-1.5">
        {eyebrow ? (
          <p
            className={cn(
              "eyebrow-label",
              tone === "indigo" ? "text-indigo" : "text-champagne",
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-charcoal">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm text-muted leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
  tone = "champagne",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  tone?: "champagne" | "indigo";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-4",
        className,
      )}
    >
      <div className="space-y-1">
        {eyebrow ? (
          <p
            className={cn(
              "eyebrow-label",
              tone === "indigo" ? "text-indigo" : "text-champagne",
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-charcoal">
          {title}
        </h2>
        {description ? (
          <p className="max-w-2xl text-sm sm:text-base text-muted leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
