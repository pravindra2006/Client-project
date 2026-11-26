import * as React from "react";
import { cn } from "@/lib/cn";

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
        "flex h-10 w-full rounded-md border bg-surface px-3.5 py-2 text-sm text-charcoal placeholder:text-muted/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-champagne disabled:cursor-not-allowed disabled:bg-champagne-soft/60 disabled:opacity-60",
        hasError
          ? "border-locked focus-visible:outline-locked"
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
        "flex min-h-24 w-full rounded-md border bg-surface px-3.5 py-2.5 text-sm text-charcoal placeholder:text-muted/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-champagne disabled:cursor-not-allowed disabled:bg-champagne-soft/60 disabled:opacity-60",
        hasError
          ? "border-locked focus-visible:outline-locked"
          : "border-border-strong hover:border-champagne/70",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export function FormField({
  label,
  htmlFor,
  required = false,
  helperText,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-charcoal"
      >
        {label}
        {required ? (
          <span className="ml-1 text-locked" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-locked">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-muted">{helperText}</p>
      ) : null}
    </div>
  );
}
