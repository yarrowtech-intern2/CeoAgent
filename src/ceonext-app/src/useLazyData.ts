import { useEffect, useState } from "react";

interface LazyState<T> {
  loading: boolean;
  data: T | null;
  error: string | null;
}

/** Fetches once per mount (re-fetches when `key` changes) — used by every
 * module view to pull its real data from the existing REST endpoints. */
export function useLazyData<T>(key: string, loader: () => Promise<T>): LazyState<T> & { reload: () => void } {
  const [state, setState] = useState<LazyState<T>>({ loading: true, data: null, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => {
        if (!cancelled) setState({ loading: false, data, error: null });
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, data: null, error: err.message || String(err) });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}
