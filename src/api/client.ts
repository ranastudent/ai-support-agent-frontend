import type { paths } from './schema';

export type StatusReport =
  paths['/api/v1/status']['get']['responses'][200]['content']['application/json'];

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000';

function isStatusReport(body: unknown): body is StatusReport {
  return typeof body === 'object' && body !== null && 'status' in body && 'checks' in body;
}

/** Resolves with the report even when a service is down. Rejects when the API cannot be reached. */
export async function fetchStatus(signal: AbortSignal): Promise<StatusReport> {
  const response = await fetch(`${API_URL.replace(/\/$/, '')}/api/v1/status`, { signal });
  const body: unknown = await response.json();
  if (!isStatusReport(body)) throw new Error(`Unexpected answer (${response.status})`);
  return body;
}
