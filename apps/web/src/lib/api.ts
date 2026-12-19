import { auth } from './firebase';

/**
 * Calls the `api` Cloud Function. In production Firebase Hosting rewrites
 * /api/** to the function; in development Vite proxies it to the emulator.
 * The signed-in user's ID token is attached so the function can verify it.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = await auth.currentUser?.getIdToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(`/api${path.startsWith('/') ? path : `/${path}`}`, { ...init, headers });
  if (!response.ok) throw new Error(`API ${response.status}: ${await response.text()}`);
  return response.json() as Promise<T>;
}
