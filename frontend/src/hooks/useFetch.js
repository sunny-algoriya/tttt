import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Generic data-fetching hook.
 * Pass a stable async fn or wrap in useCallback. Returns { data, loading, error, refetch, setData }.
 */
export default function useFetch(fn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const cancelled = useRef(false);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fn();
      if (!cancelled.current) setData(result);
    } catch (e) {
      if (!cancelled.current) setError(e);
    } finally {
      if (!cancelled.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    cancelled.current = false;
    run();
    return () => {
      cancelled.current = true;
    };
  }, [run]);

  return { data, loading, error, refetch: run, setData };
}
