import { getApps, initializeApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';

const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
const storageHost = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
export const PROJECT_ID = process.env.GCLOUD_PROJECT ?? 'demo-afiya';

// Never let the tests touch a real project.
if (!authHost || !firestoreHost || !storageHost) {
  throw new Error('Start the tests through the Firebase emulators: run `pnpm test` from the repo root.');
}
if (!PROJECT_ID.startsWith('demo-')) {
  throw new Error(`Tests only run against a demo-* emulator project, not "${PROJECT_ID}".`);
}

if (!getApps().length) initializeApp({ projectId: PROJECT_ID, storageBucket: `${PROJECT_ID}.appspot.com` });

type TestUser = { uid: string; idToken: string; email: string };

async function identityToolkit(method: string, body: Record<string, unknown>) {
  const response = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=fake-api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, returnSecureToken: true }),
  });
  if (!response.ok) throw new Error(`${method} failed: ${await response.text()}`);
  return response.json() as Promise<{ localId: string; idToken: string }>;
}

let counter = 0;

/** Creates an email/password user in the Auth emulator and returns a fresh ID token. */
export async function createUser(name = 'user'): Promise<TestUser> {
  const email = `${name}-${++counter}@example.test`;
  const { localId, idToken } = await identityToolkit('signUp', { email, password: 'password123' });
  return { uid: localId, idToken, email };
}

/** Signs in again, e.g. to get a token that carries newly set custom claims. */
export async function freshToken(email: string) {
  return (await identityToolkit('signInWithPassword', { email, password: 'password123' })).idToken;
}

/** Wipes every user, document and file from the emulators. */
export async function resetEmulators() {
  await fetch(`http://${authHost}/emulator/v1/projects/${PROJECT_ID}/accounts`, { method: 'DELETE' });
  await fetch(`http://${firestoreHost}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`, { method: 'DELETE' });
  await getStorage().bucket().deleteFiles();
}

export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
