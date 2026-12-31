import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client';
import { callAwake } from './session';
import { useGuard } from './useGuard';

type Loaded<T> = { path: string; data: T | null; problem: string | null };

/** Loads one address of the API for a page. `null` loads nothing. */
export function useLoad<T>(path: string | null) {
  const guard = useGuard();
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  /** Counts requests, so that an answer that was overtaken by a newer one is ignored. */
  const latest = useRef(0);

  const load = useCallback(async () => {
    if (path === null) return;
    const mine = ++latest.current;
    let next: Loaded<T>;
    try {
      next = { path, data: await guard(callAwake<T>(path)), problem: null };
    } catch (error) {
      next = { path, data: null, problem: errorMessage(error) };
    }
    if (mine === latest.current) setLoaded(next);
  }, [path, guard]);

  /** Looks for news. What is on the page stays when that fails. */
  const refresh = useCallback(async () => {
    if (path === null) return;
    const mine = latest.current;
    const data = await guard(callAwake<T>(path));
    if (mine === latest.current) setLoaded({ path, data, problem: null });
  }, [path, guard]);

  useEffect(() => {
    void load();
    return () => {
      latest.current += 1;
    };
  }, [load]);

  const current = loaded?.path === path ? loaded : null;
  return {
    data: current?.data ?? null,
    problem: current?.problem ?? null,
    loading: path !== null && current === null,
    reload: load,
    refresh,
  };
}
