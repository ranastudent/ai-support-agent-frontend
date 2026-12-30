import type { DocumentInfo } from '../api/client';
import { wakeServer } from '../api/wake';
import { callAsUser } from '../auth/session';

/** The API checks the same limits again. */
const EXTENSIONS = ['.pdf', '.txt', '.md', '.markdown', '.csv'];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const ACCEPT = EXTENSIONS.join(',');

export const STATUS_LABELS = {
  pending: 'Waiting',
  processing: 'Processing',
  ready: 'Ready',
  failed: 'Failed',
} as const satisfies Record<DocumentInfo['status'], string>;

/** Finds a problem before a long upload. Returns null when the file looks fine. */
export function findProblem(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!EXTENSIONS.some((extension) => name.endsWith(extension)))
    return 'Choose a PDF, TXT, Markdown (.md) or CSV file.';
  if (file.size > MAX_FILE_BYTES) return 'This file is larger than 10 MB.';
  if (file.size === 0) return 'This file is empty.';
  return null;
}

async function call<T>(...request: Parameters<typeof callAsUser>): Promise<T> {
  await wakeServer();
  return callAsUser<T>(...request);
}

export const listDocuments = async () =>
  (await call<{ documents: DocumentInfo[] }>('/documents')).documents;

export const uploadDocument = (file: File) =>
  call<DocumentInfo>(`/documents?filename=${encodeURIComponent(file.name)}`, {
    method: 'POST',
    body: file,
  });

export const retryDocument = (id: string) =>
  call<DocumentInfo>(`/documents/${id}/retry`, { method: 'POST' });

export const deleteDocument = (id: string) => call<void>(`/documents/${id}`, { method: 'DELETE' });
