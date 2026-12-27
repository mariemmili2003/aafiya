import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { type RulesTestEnvironment, assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';

import { PROJECT_ID } from './helpers.js';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
  });
});

afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'users/alice'), {
      displayName: 'Alice', accountType: 'professional', professional: { verificationStatus: 'pending' },
    });
  });
});

const as = (uid: string, claims: Record<string, unknown> = {}) => env.authenticatedContext(uid, claims).firestore();

describe('users/{uid} reads', () => {
  it('lets a user read their own profile', () => assertSucceeds(getDoc(doc(as('alice'), 'users/alice'))));
  it('stops a user reading someone else', () => assertFails(getDoc(doc(as('bob'), 'users/alice'))));
  it('stops signed-out visitors', () => assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'users/alice'))));
  it('lets an admin read any profile', () => assertSucceeds(getDoc(doc(as('root', { admin: true }), 'users/alice'))));
  it('stops listing all users', () => assertFails(getDocs(collection(as('alice'), 'users'))));
});

// Issue #4: every write goes through the API (Admin SDK), never straight from the browser.
describe('users/{uid} writes from the browser', () => {
  it('blocks editing your own name', () => assertFails(updateDoc(doc(as('alice'), 'users/alice'), { displayName: 'Other' })));
  it('blocks verifying yourself', () => assertFails(updateDoc(doc(as('alice'), 'users/alice'), { 'professional.verificationStatus': 'verified' })));
  it('blocks changing your account type', () => assertFails(updateDoc(doc(as('alice'), 'users/alice'), { accountType: 'patient' })));
  it('blocks giving yourself a role', () => assertFails(updateDoc(doc(as('alice'), 'users/alice'), { role: 'admin' })));
  it('blocks creating a profile', () => assertFails(setDoc(doc(as('carol'), 'users/carol'), { displayName: 'Carol' })));
  it('blocks deleting your profile', () => assertFails(deleteDoc(doc(as('alice'), 'users/alice'))));
  it('blocks writes even for admins', () => assertFails(updateDoc(doc(as('root', { admin: true }), 'users/alice'), { displayName: 'x' })));
});

// Issue #18
describe('providers/{uid}', () => {
  beforeEach(() => env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'providers/listed'), { published: true, displayName: 'Dr Karim' });
    await setDoc(doc(context.firestore(), 'providers/hidden'), { published: false, displayName: 'Dr Hidden' });
  }));
  const visitor = () => env.unauthenticatedContext().firestore();

  it('lets anyone read a published listing', () => assertSucceeds(getDoc(doc(visitor(), 'providers/listed'))));
  it('hides a listing that is not published', () => assertFails(getDoc(doc(visitor(), 'providers/hidden'))));
  it('hides unpublished listings from lists too', () => assertFails(getDocs(collection(visitor(), 'providers'))));
  it('blocks publishing yourself', () => assertFails(setDoc(doc(as('alice'), 'providers/alice'), { published: true })));
  it('blocks editing and deleting your listing', async () => {
    await assertFails(updateDoc(doc(as('listed'), 'providers/listed'), { displayName: 'x' }));
    await assertFails(deleteDoc(doc(as('listed'), 'providers/listed')));
  });
});

describe('other collections', () => {
  it('are closed by default', () => assertFails(getDoc(doc(as('alice'), 'anything/else'))));
  it.each(['reports/one', 'settings/public'])('keeps %s private', path => assertFails(getDoc(doc(as('alice'), path))));
});
