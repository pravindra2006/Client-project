import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", hasError = false, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      aria-invalid={hasError || undefined}
      className={cn(
        "flex h-11 w-full rounded-lg border bg-surface px-3.5 py-2 text-base sm:text-sm text-charcoal shadow-2xs placeholder:text-muted/60 transition-[border-color,box-shadow] focus-visible:outline-none focus-visible:border-champagne focus-visible:ring-4 focus-visible:ring-champagne/15 disabled:cursor-not-allowed disabled:bg-champagne-soft/60 disabled:opacity-60",
        hasError
          ? "border-locked focus-visible:border-locked focus-visible:ring-locked/15"
          : "border-border-strong hover:border-champagne/70",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError = false, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        "flex min-h-24 w-full rounded-lg border bg-surface px-3.5 py-2.5 text-base sm:text-sm text-charcoal shadow-2xs placeholder:text-muted/60 transition-[border-color,box-shadow] focus-visible:outline-none focus-visible:border-champagne focus-visible:ring-4 focus-visible:ring-champagne/15 disabled:cursor-not-allowed disabled:bg-champagne-soft/60 disabled:opacity-60",
        hasError
          ? "border-locked focus-visible:border-locked focus-visible:ring-locked/15"
          : "border-border-strong hover:border-champagne/70",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export const Checkbox = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    type="checkbox"
    className={cn(
      "h-4 w-4 rounded border border-border-strong accent-champagne cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Checkbox.displayName = "Checkbox";

export function FormField({
  label,
  htmlFor,
  required = false,
  helperText,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  helperText?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const displayHelper = hint ?? helperText;
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="ml-1 text-locked" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {error ? (
        <p role="alert" className="text-sm font-medium text-locked">
          {error}
        </p>
      ) : displayHelper ? (
        <p className="text-sm text-muted">{displayHelper}</p>
      ) : null}
    </div>
  );
}
