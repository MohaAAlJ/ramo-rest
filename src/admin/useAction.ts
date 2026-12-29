import { useCallback, useRef, useState } from 'react';
import { useToast } from '../components/ui';
import { errorMessage } from '../lib/api';

/**
 * Runs one write at a time, so a double click never fires twice. Resolves to true on success.
 * Failures become a toast, or stay in `error` when `inlineErrors` is set (forms inside modals).
 */
export function useAction({ inlineErrors = false } = {}) {
  const notify = useToast();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (work: () => Promise<unknown>, success?: string) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
      if (success) notify(success);
      return true;
    } catch (cause) {
      if (inlineErrors) setError(errorMessage(cause));
      else notify(errorMessage(cause), 'error');
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [notify, inlineErrors]);

  return { busy, error, setError, run };
}
