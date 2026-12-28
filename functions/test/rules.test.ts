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

// Issue #23
describe('contactRequests/{id}', () => {
  beforeEach(() => env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, 'contactRequests/r1'), { patientUid: 'pat', providerUid: 'pro', phone: '+21620123456' });
    await setDoc(doc(db, 'users/pro'), { accountType: 'professional', professional: { verificationStatus: 'verified' } });
    await setDoc(doc(db, 'users/other'), { accountType: 'professional', professional: { verificationStatus: 'verified' } });
  }));
  const read = (uid: string, claims = {}) => getDoc(doc(as(uid, claims), 'contactRequests/r1'));

  it('lets the patient read it', () => assertSucceeds(read('pat')));
  it('lets the professional read it', () => assertSucceeds(read('pro')));
  it('stops third parties', async () => {
    await assertFails(read('bob'));
    await assertFails(read('other'));
    await assertFails(read('root', { admin: true }));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'contactRequests/r1')));
  });
  it('stops a professional an admin removed', async () => {
    await env.withSecurityRulesDisabled(context =>
      updateDoc(doc(context.firestore(), 'users/pro'), { 'professional.unpublished': true }));
    await assertFails(read('pro'));
  });
  it('blocks every write', async () => {
    await assertFails(setDoc(doc(as('pat'), 'contactRequests/r2'), { patientUid: 'pat', providerUid: 'pro' }));
    await assertFails(updateDoc(doc(as('pro'), 'contactRequests/r1'), { status: 'accepted' }));
    await assertFails(deleteDoc(doc(as('pat'), 'contactRequests/r1')));
  });
});

// Issues #25 and #26
describe('server-only collections', () => {
  it.each(['mail', 'rateLimits'])('blocks %s for everyone', async name => {
    await assertFails(getDoc(doc(as('root', { admin: true }), `${name}/x`)));
    await assertFails(setDoc(doc(as('alice'), `${name}/x`), { to: 'a@example.test' }));
  });
});
