import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "consultancy"
  | "outline"
  | "ghost"
  | "locked"
  | "soft";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-champagne text-surface hover:bg-champagne-hover border border-champagne shadow-sm shadow-champagne/20",
  secondary:
    "bg-charcoal text-surface hover:bg-charcoal/90 border border-charcoal shadow-xs",
  consultancy:
    "bg-indigo text-surface hover:bg-indigo-hover border border-indigo shadow-sm shadow-indigo/20",
  outline:
    "bg-surface text-charcoal border border-border-strong hover:bg-champagne-soft/60 hover:border-champagne/60 shadow-2xs",
  ghost:
    "bg-transparent text-charcoal hover:bg-champagne-soft border border-transparent",
  locked:
    "bg-locked-soft text-locked border border-locked/25 hover:bg-locked hover:text-surface hover:border-locked",
  soft: "bg-indigo-soft text-indigo hover:bg-indigo/10 border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-7 text-base",
  icon: "h-10 w-10 p-0",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      asChild = false,
      isLoading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const resolvedDisabled = disabled || isLoading;

    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        disabled={resolvedDisabled}
        aria-busy={isLoading || undefined}
        className={cn(
          "btn-animate inline-flex items-center justify-center gap-2 rounded-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";
