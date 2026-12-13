import { useEffect, useState } from 'react';

const TIMEOUT_MS = 5000;

export function useApi(path, body) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ data: null, error: false });
  const key = JSON.stringify([path, body, attempt]);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(path, {
          method: body === undefined ? 'GET' : 'POST',
          headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
          body,
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)]),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!controller.signal.aborted) setState({ key, data, error: false });
      } catch {
        if (!controller.signal.aborted) {
          setState(previous => ({ ...previous, key, error: true }));
        }
      }
    }

    load();
    return () => controller.abort();
  }, [path, body, key]);

  return {
    data: path ? state.data : null,
    pending: Boolean(path) && state.key !== key,
    error: Boolean(path) && state.key === key && state.error,
    retry: () => setAttempt(value => value + 1),
  };
}
