import * as React from "react";

/**
 * Loads async data for a component and re-runs when `deps` change.
 *
 * Only the most recent request may update state: if dependencies change while
 * an earlier request is still in flight (e.g. quickly switching product
 * filters), the stale response is discarded instead of overwriting newer data.
 */
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  deps: React.DependencyList = [],
  initialData: T | null = null,
) {
  const [data, setData] = React.useState<T | null>(initialData);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const latestRequest = React.useRef(0);
  const fetcherRef = React.useRef(fetcher);
  fetcherRef.current = fetcher;

  React.useEffect(() => {
    return () => {
      // Invalidate any in-flight request on unmount.
      latestRequest.current += 1;
    };
  }, []);

  const load = React.useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      if (requestId === latestRequest.current) setData(result);
    } catch (err) {
      if (requestId === latestRequest.current) {
        setError(
          err instanceof Error ? err.message : "Failed to load requested data.",
        );
      }
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
    // `deps` is the caller's dependency list for the fetcher.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  React.useEffect(() => {
    void load();
  }, [load]);

  return { data, setData, loading, error, reload: load };
}
