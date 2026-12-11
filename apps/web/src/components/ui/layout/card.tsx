import * as React from "react";
import { cn } from "@/lib/utils";

export const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("surface-card", className)} {...props} />
));
Card.displayName = "Card";

export const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement> & {
    /** Heading level; use "h1" when the card title is the page's main heading. */
    as?: "h1" | "h2" | "h3";
  }
>(({ className, as: Heading = "h3", ...props }, ref) => (
  <Heading
    ref={ref}
    className={cn(
      "text-xl font-semibold leading-tight text-charcoal",
      className,
    )}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn("text-sm text-muted", className)} {...props} />
));
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

export function StatCard({
  label,
  value,
  helper,
  icon,
  tone = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  helper?: string;
  icon?: React.ReactNode;
  tone?: "default" | "champagne" | "indigo" | "success";
  className?: string;
}) {
  const toneClasses = {
    default: "text-charcoal",
    champagne: "text-champagne",
    indigo: "text-indigo",
    success: "text-success",
  }[tone];
  const iconClasses = {
    default: "bg-frame text-charcoal",
    champagne: "bg-champagne-soft text-champagne",
    indigo: "bg-indigo-soft text-indigo",
    success: "bg-success-soft text-success",
  }[tone];

  return (
    <Card className={cn("card-hover-lift relative overflow-hidden", className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-medium text-muted leading-snug">{label}</p>
          {icon ? (
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&_svg]:h-4.5 [&_svg]:w-4.5",
                iconClasses,
              )}
            >
              {icon}
            </span>
          ) : null}
        </div>
        <p
          className={cn(
            "mt-3 text-3xl font-bold tracking-tight tabular-nums",
            toneClasses,
          )}
        >
          {value}
        </p>
        {helper ? <p className="mt-1 text-xs text-muted">{helper}</p> : null}
      </CardContent>
    </Card>
  );
}
