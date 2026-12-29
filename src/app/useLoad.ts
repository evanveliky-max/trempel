import { useEffect, useEffectEvent, useState } from 'react';
import { isAbort } from '../api/errors';

export type Loaded<T> = ({ state: 'loading'; data: null; /** The answer to the key before this one. */ previous: T | null } | { state: 'error'; data: null } | { state: 'ready'; data: T }) & { retry(): void };

/** Loads data for a page. A new key loads again, an answer for an old key is dropped. */
export function useLoad<T>(key: string, load: (signal: AbortSignal) => Promise<T>): Loaded<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ request: string; data: T } | { request: string; failed: true } | null>(null);
  const request = `${attempt} ${key}`;
  const run = useEffectEvent(load);

  useEffect(() => {
    const stop = new AbortController();
    run(stop.signal).then(
      (data) => {
        if (!stop.signal.aborted) setResult({ request, data });
      },
      (e: unknown) => {
        if (stop.signal.aborted) return;
        if (!isAbort(e)) console.warn('Loading failed', e);
        setResult({ request, failed: true });
      },
    );
    return () => stop.abort();
  }, [request]);

  const retry = () => setAttempt(attempt + 1);
  if (result?.request !== request) return { state: 'loading', data: null, previous: result && 'data' in result ? result.data : null, retry };
  return 'failed' in result ? { state: 'error', data: null, retry } : { state: 'ready', data: result.data, retry };
}
