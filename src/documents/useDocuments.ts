import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { errorMessage, type DocumentInfo } from '../api/client';
import { useAuth } from '../auth/auth-context';
import { isLoggedOut } from '../auth/session';
import * as api from './documents';

export const REFRESH_EVERY_MS = 4_000;

const isWorking = ({ status }: DocumentInfo) => status === 'pending' || status === 'processing';

export function useDocuments() {
  const { sessionEnded } = useAuth();
  /** Null until the first answer. */
  const [documents, setDocuments] = useState<DocumentInfo[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** Read out by screen readers. */
  const [news, setNews] = useState('');
  const shown = useRef<DocumentInfo[]>([]);
  /** Counts changes, so that an answer that was overtaken by a newer one is ignored. */
  const version = useRef(0);

  const show = useCallback((next: DocumentInfo[], message: string) => {
    version.current += 1;
    shown.current = next;
    setDocuments(next);
    setProblem(null);
    if (message) setNews(message);
  }, []);

  /** Goes to the login page when the login has ended. */
  const guard = useCallback(
    async <T>(request: Promise<T>): Promise<T> => {
      try {
        return await request;
      } catch (error) {
        if (isLoggedOut(error)) sessionEnded();
        throw error;
      }
    },
    [sessionEnded],
  );

  const load = useCallback(async () => {
    const started = version.current;
    try {
      const next = await guard(api.listDocuments());
      if (started === version.current) show(next, describeChanges(shown.current, next));
    } catch (error) {
      if (started === version.current) setProblem(errorMessage(error));
    }
  }, [guard, show]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useSyncExternalStore(watchVisibility, isVisible);
  const refreshing = visible && documents !== null && documents.some(isWorking);
  useEffect(() => {
    if (!refreshing) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const refreshLater = () => {
      timer = setTimeout(() => {
        void load().then(() => {
          if (active) refreshLater();
        });
      }, REFRESH_EVERY_MS);
    };
    refreshLater();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [refreshing, load]);

  return {
    documents,
    problem,
    news,
    reload: () => {
      setProblem(null);
      void load();
    },
    upload: async (file: File) => {
      const added = await guard(api.uploadDocument(file));
      show([added, ...shown.current], `${added.filename} was uploaded.`);
    },
    retry: async (id: string) => {
      const changed = await guard(api.retryDocument(id));
      const next = shown.current.map((document) => (document.id === id ? changed : document));
      show(next, `${changed.filename}: ${api.STATUS_LABELS[changed.status]}.`);
    },
    remove: async ({ id, filename }: DocumentInfo) => {
      await guard(api.deleteDocument(id));
      const next = shown.current.filter((document) => document.id !== id);
      show(next, `${filename} was deleted.`);
    },
  };
}

function describeChanges(before: DocumentInfo[], after: DocumentInfo[]): string {
  return after
    .filter(({ id, status }) => before.some((old) => old.id === id && old.status !== status))
    .map(({ filename, status, error }) =>
      [`${filename}: ${api.STATUS_LABELS[status]}.`, error].filter(Boolean).join(' '),
    )
    .join(' ');
}

const isVisible = () => document.visibilityState === 'visible';

function watchVisibility(callback: () => void) {
  document.addEventListener('visibilitychange', callback);
  return () => document.removeEventListener('visibilitychange', callback);
}
