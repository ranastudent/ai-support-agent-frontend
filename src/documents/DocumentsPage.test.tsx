import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocumentInfo } from '../api/client';
import { resetWakeState, RETRY_EVERY_MS, SLOW_AFTER_MS } from '../api/wake';
import { App } from '../App';
import { REFRESH_EVERY_MS } from './useDocuments';

const account = {
  user: {
    id: 'u',
    email: 'a@b.c',
    emailVerified: true,
    hasGoogle: true,
    hasPassword: false,
    name: null,
    role: 'owner',
  },
  business: { id: 'b', name: 'Dhaka Tea House' },
};
const document_ = (changes: Partial<DocumentInfo> = {}): DocumentInfo => ({
  id: 'd1',
  filename: 'menu.pdf',
  type: 'pdf',
  status: 'ready',
  pageCount: 3,
  error: null,
  createdAt: '2026-12-30T10:00:00.000Z',
  ...changes,
});
const refusal = (status: number, message: string) => () =>
  Response.json({ error: { code: 'x', message } }, { status });
const asleep = () => {
  throw new TypeError('Failed to fetch');
};

type Handler = (init: RequestInit, url: string) => Response;
let api: Record<string, Handler>;
let stored: DocumentInfo[];
const calls: string[] = [];
const count = (call: string) => calls.filter((made) => made === call).length;

const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const open = async () => {
  render(
    <MemoryRouter initialEntries={['/dashboard/documents']}>
      <App />
    </MemoryRouter>,
  );
  await wait();
};
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await wait();
};
const choose = (name: string, content: BlobPart = 'hello') => {
  const file = new File([content], name);
  fireEvent.change(screen.getByLabelText('File'), { target: { files: [file] } });
  return file;
};
const news = () => screen.getByRole('status', { name: 'News' });
const setVisibility = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  fireEvent(document, new Event('visibilitychange'));
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.setItem('logged-in', '1');
  resetWakeState();
  calls.length = 0;
  stored = [];
  api = {
    'GET /status': () =>
      Response.json({ status: 'ok', checks: { database: 'ok', redis: 'disabled' } }),
    'POST /auth/refresh': () => Response.json({ accessToken: 'token', expiresInSeconds: 900 }),
    'GET /me': () => Response.json(account),
    'GET /documents': () => Response.json({ documents: stored }),
  };
  vi.stubGlobal('fetch', (url: string, init: RequestInit = {}) => {
    const call = `${init.method ?? 'GET'} ${url.replace('/api/v1', '').split('?')[0]}`;
    calls.push(call);
    return new Promise((resolve) => resolve(api[call]?.(init, url)));
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the list', () => {
  it('is reached from the overview and says when it is empty', async () => {
    await open();
    fireEvent.click(screen.getByRole('link', { name: 'Overview' }));
    fireEvent.click(screen.getByRole('link', { name: 'Add documents' }));
    await wait();
    expect(screen.getByText('You have no documents yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Documents' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText(/Do not upload private or personal information/)).toBeInTheDocument();
  });

  it('shows the status, the pages and the reason of each document', async () => {
    stored = [
      document_(),
      document_({ id: 'd2', filename: 'a.txt', status: 'failed', pageCount: null, error: 'No.' }),
    ];
    await open();
    expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      expect.stringContaining('Ready · 3 pages'),
      expect.stringMatching(/Failed.*No\./),
    ]);
    expect(screen.queryByRole('button', { name: 'Retry menu.pdf' })).not.toBeInTheDocument();
  });

  it('refreshes only while something is waiting and the tab is visible', async () => {
    stored = [document_({ status: 'pending' })];
    await open();
    expect(count('GET /documents')).toBe(1);
    await wait(REFRESH_EVERY_MS);
    expect(count('GET /documents')).toBe(2);

    setVisibility('hidden');
    await wait(REFRESH_EVERY_MS * 5);
    expect(count('GET /documents')).toBe(2);

    setVisibility('visible');
    stored = [document_({ status: 'ready' })];
    await wait(REFRESH_EVERY_MS);
    expect(news()).toHaveTextContent('menu.pdf: Ready.');
    await wait(REFRESH_EVERY_MS * 5);
    expect(count('GET /documents')).toBe(3);
  });

  it('keeps the list when a refresh fails, and continues', async () => {
    stored = [document_({ status: 'processing' })];
    await open();
    const answer = api['GET /documents']!;
    api['GET /documents'] = asleep;
    await wait(REFRESH_EVERY_MS);
    expect(screen.getByRole('alert')).toHaveTextContent('did not answer');
    expect(screen.getByText('menu.pdf')).toBeInTheDocument();
    api['GET /documents'] = answer;
    await wait(REFRESH_EVERY_MS);
    expect(screen.queryByText(/did not answer/)).not.toBeInTheDocument();
  });

  it('can be loaded again when the server did not answer', async () => {
    const answer = api['GET /documents']!;
    api['GET /documents'] = asleep;
    await open();
    expect(screen.getByText(/did not answer/)).toBeInTheDocument();
    api['GET /documents'] = answer;
    await press('Try again');
    expect(screen.getByText('You have no documents yet.')).toBeInTheDocument();
  });

  it('goes to the login page when the login has ended', async () => {
    await open();
    api['POST /documents'] = refusal(401, 'x');
    api['POST /auth/refresh'] = refusal(401, 'x');
    choose('a.txt');
    await press('Upload');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
});

describe('uploading', () => {
  it('sends the file as it is and shows it in the list', async () => {
    let body: unknown;
    let address = '';
    api['POST /documents'] = (init, url) => {
      body = init.body;
      address = url;
      return Response.json(document_({ filename: 'চা & মেনু.pdf', status: 'pending' }), {
        status: 201,
      });
    };
    await open();
    const file = choose('চা & মেনু.pdf');
    await press('Upload');
    expect(body).toBe(file);
    expect(new URL(address, 'https://x').searchParams.get('filename')).toBe('চা & মেনু.pdf');
    expect(screen.getByRole('listitem')).toHaveTextContent('Waiting');
    expect(news()).toHaveTextContent('was uploaded');
  });

  it.each([
    ['photo.png', 'hello', 'Choose a PDF'],
    ['a.txt', '', 'empty'],
    ['big.pdf', new Uint8Array(10 * 1024 * 1024 + 1), 'larger than 10 MB'],
  ])('refuses %s before sending it', async (name, content, message) => {
    await open();
    choose(name, content);
    expect(screen.getByLabelText('File')).toHaveAccessibleDescription(
      expect.stringContaining(message) as string,
    );
    await press('Upload');
    expect(count('POST /documents')).toBe(0);
    expect(screen.getByLabelText('File')).toHaveFocus();
  });

  it('shows why the API refused a file', async () => {
    api['POST /documents'] = refusal(422, 'This PDF has no text.');
    await open();
    choose('scan.pdf');
    await press('Upload');
    expect(screen.getByRole('alert')).toHaveTextContent('This PDF has no text.');
    expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument();
  });

  it('waits for a sleeping server', async () => {
    const awake = api['GET /status']!;
    await open();
    resetWakeState();
    api['GET /status'] = asleep;
    api['POST /documents'] = () => Response.json(document_(), { status: 201 });
    choose('menu.pdf');
    await press('Upload');
    await wait(SLOW_AFTER_MS);
    expect(screen.getByText(/sleeping server/)).toBeInTheDocument();
    api['GET /status'] = awake;
    await wait(RETRY_EVERY_MS);
    expect(screen.getByText('menu.pdf')).toBeInTheDocument();
  });
});

describe('retry and delete', () => {
  it('retries a failed document', async () => {
    stored = [document_({ status: 'failed', error: 'No.' })];
    api['POST /documents/d1/retry'] = () => Response.json(document_({ status: 'pending' }));
    await open();
    await press('Retry menu.pdf');
    expect(screen.getByRole('listitem')).toHaveTextContent('Waiting');
    expect(news()).toHaveTextContent('menu.pdf: Waiting.');
  });

  it('asks before it deletes, and moves the focus to a sensible place', async () => {
    stored = [document_()];
    api['DELETE /documents/d1'] = () => new Response(null, { status: 204 });
    await open();
    await press('Delete menu.pdf');
    expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus();
    await press('Keep it');
    expect(screen.getByRole('button', { name: 'Delete menu.pdf' })).toHaveFocus();
    expect(count('DELETE /documents/d1')).toBe(0);

    await press('Delete menu.pdf');
    await press('Yes, delete it');
    expect(screen.queryByText('menu.pdf')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your documents' })).toHaveFocus();
    expect(news()).toHaveTextContent('menu.pdf was deleted.');
  });

  it('is not undone by an older answer that arrives late', async () => {
    stored = [document_({ status: 'pending' })];
    await open();
    let answerLate: (response: Response) => void = () => {};
    const normalFetch = fetch;
    vi.stubGlobal('fetch', (url: string, init: RequestInit) =>
      url.endsWith('/documents')
        ? new Promise<Response>((resolve) => (answerLate = resolve))
        : normalFetch(url, init),
    );
    await wait(REFRESH_EVERY_MS);
    api['DELETE /documents/d1'] = () => new Response(null, { status: 204 });
    await press('Delete menu.pdf');
    await press('Yes, delete it');
    answerLate(Response.json({ documents: stored }));
    await wait();
    expect(screen.queryByText('menu.pdf')).not.toBeInTheDocument();
  });

  it('keeps the document when deleting fails', async () => {
    stored = [document_()];
    api['DELETE /documents/d1'] = asleep;
    await open();
    await press('Delete menu.pdf');
    await press('Yes, delete it');
    expect(screen.getByText(/did not answer/)).toBeInTheDocument();
    expect(screen.getByText('menu.pdf')).toBeInTheDocument();
  });
});
