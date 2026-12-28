import { auth } from './firebase';

/** A refused API call: `status` is the HTTP status, `body` the JSON answer (`{ error, … }`). */
export class ApiError extends Error {
  constructor(readonly status: number, readonly body: Record<string, unknown>) {
    super(`API ${status}: ${JSON.stringify(body)}`);
  }
}

async function request(path: string, init: RequestInit) {
  const headers = new Headers(init.headers);
  const token = await auth.currentUser?.getIdToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(`/api${path.startsWith('/') ? path : `/${path}`}`, { ...init, headers });
  if (!response.ok) throw new ApiError(response.status, await response.json().catch(() => ({})) as Record<string, unknown>);
  return response;
}

/**
 * Calls the `api` Cloud Function. In production Firebase Hosting rewrites
 * /api/** to the function; in development Vite proxies it to the emulator.
 * The signed-in user's ID token is attached so the function can verify it.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  return (await request(path, init)).json() as Promise<T>;
}

/** Same, for routes that answer with a file. */
export async function apiFetchFile(path: string): Promise<Blob> {
  return (await request(path, {})).blob();
}
