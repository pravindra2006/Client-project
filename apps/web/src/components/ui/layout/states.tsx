import * as React from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../primitives/button";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-champagne-soft", className)}
      {...props}
    />
  );
}

export function CardSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading content"
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="surface-card p-5 space-y-3">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface/70 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-champagne-soft text-champagne ring-8 ring-champagne-soft/40">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="font-serif text-xl font-semibold text-charcoal">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm text-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  description = "An unexpected issue occurred while loading this section. Please try again.",
  onRetry,
  retryLabel = "Retry",
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-locked/30 bg-locked-soft px-6 py-10 text-center",
        className,
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface text-locked shadow-2xs">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-serif text-lg font-semibold text-locked">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-charcoal/80">{description}</p>
      {onRetry ? (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-5 border-locked/40 text-locked hover:bg-surface"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes("dynamically imported module") ||
    msg.includes("importing a module script failed") ||
    msg.includes("chunkloaderror") ||
    msg.includes("loading chunk")
  );
}

const CHUNK_RELOAD_KEY = "dph_chunk_reloaded_at";

export class ErrorBoundary extends React.Component<
  {
    children: React.ReactNode;
    fallbackTitle?: string;
    fallbackDescription?: string;
  },
  { hasError: boolean; isChunkError: boolean }
> {
  constructor(props: {
    children: React.ReactNode;
    fallbackTitle?: string;
    fallbackDescription?: string;
  }) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }

  static getDerivedStateFromError(error: unknown) {
    return { hasError: true, isChunkError: isChunkLoadError(error) };
  }

  componentDidCatch(error: unknown) {
    if (!isChunkLoadError(error) || typeof window === "undefined") return;
    try {
      const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
      if (Date.now() - last > 15_000) {
        window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          title={
            this.state.isChunkError
              ? "App updated — please refresh"
              : this.props.fallbackTitle
          }
          description={
            this.state.isChunkError
              ? "A new version of the site was deployed. Click Retry to reload the latest page."
              : this.props.fallbackDescription
          }
          onRetry={() => {
            if (this.state.isChunkError && typeof window !== "undefined") {
              window.location.reload();
              return;
            }
            this.setState({ hasError: false, isChunkError: false });
          }}
        />
      );
    }
    return this.props.children;
  }
}
