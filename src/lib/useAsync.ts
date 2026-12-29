import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from './api';

/** Loads data for a screen and ignores stale responses. Pass a stable `load` (module function or useCallback). */
export function useAsync<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const result = await load();
      if (request === latest.current) { setData(result); setError(''); }
    } catch (cause) {
      if (request === latest.current) setError(errorMessage(cause));
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void reload();
    return () => { latest.current++; };
  }, [reload]);

  return { data, error, loading, reload };
}
