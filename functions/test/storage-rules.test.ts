import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { type RulesTestEnvironment, assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';

import { PROJECT_ID } from './helpers.js';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    storage: { rules: readFileSync(new URL('../../storage.rules', import.meta.url), 'utf8') },
  });
});

afterAll(() => env.cleanup());

// clearStorage() leaves files in folders behind, so each test gets its own user.
let counter = 0;
let owner: string;
let path: string;
beforeEach(() => {
  owner = `alice${++counter}`;
  path = `verification/${owner}/diploma-1`;
});

const at = (uid: string | null, path: string, claims: Record<string, unknown> = {}) =>
  ref((uid ? env.authenticatedContext(uid, claims) : env.unauthenticatedContext()).storage(), path);
const put = (uid: string | null, path: string, contentType = 'application/pdf', size = 10) =>
  uploadBytes(at(uid, path), new Uint8Array(size), { contentType });

// Issue #16
describe('verification/{uid}/{file}', () => {
  it.each(['application/pdf', 'image/jpeg', 'image/png'])('lets the owner add a %s', type => assertSucceeds(put(owner, path, type)));
  it.each(['image/svg+xml', 'text/html', 'image/gif'])('rejects a %s', type => assertFails(put(owner, path, type)));
  it('rejects a file of 10 MB or more', () => assertFails(put(owner, path, 'application/pdf', 10 * 1024 * 1024)));
  it.each(['cv-1', 'diploma-4', 'diploma-1.html', 'diploma-1/extra'])('rejects the name %s', name => assertFails(put(owner, `verification/${owner}/${name}`)));
  it('rejects someone else and signed-out visitors', async () => {
    await assertFails(put('bob', path));
    await assertFails(put(null, path));
  });

  it('stops the owner overwriting or deleting a file', async () => {
    await assertSucceeds(put(owner, path));
    await assertFails(put(owner, path));
    await assertFails(deleteObject(at(owner, path)));
  });

  it('is readable by the owner and admins only', async () => {
    await assertSucceeds(put(owner, path));
    await assertSucceeds(getBytes(at(owner, path)));
    await assertSucceeds(getBytes(at('root', path, { admin: true })));
    await assertFails(getBytes(at('bob', path)));
    await assertFails(getBytes(at(null, path)));
  });
});
