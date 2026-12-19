import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

import { createUser, freshToken, resetEmulators, sleep } from './helpers.js';
import { createApi } from '../src/api.js';

const app = createApi();
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const userDoc = (uid: string) => getFirestore().collection('users').doc(uid);

const patient = { accountType: 'patient', displayName: 'Amira Ben Salah', governorate: 'Sfax' };
const professional = { accountType: 'professional', displayName: 'Dr Karim', governorate: 'Sousse', specialty: 3, subSpecialty: 'orthophonie' };

beforeEach(resetEmulators);

describe('GET /api/health', () => {
  it('answers ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('authentication', () => {
  it('rejects a request without a token', async () => {
    expect((await request(app).get('/api/me')).status).toBe(401);
  });

  it('rejects a malformed token', async () => {
    expect((await request(app).get('/api/me').set(bearer('not-a-token'))).status).toBe(401);
  });
});

describe('GET /api/me', () => {
  it('creates the profile document on first call', async () => {
    const user = await createUser();
    const res = await request(app).get('/api/me').set(bearer(user.idToken));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ uid: user.uid, email: user.email, admin: false });
    expect((await userDoc(user.uid).get()).exists).toBe(true);
  });
});

describe('POST /api/profile', () => {
  it('saves a patient profile', async () => {
    const user = await createUser();
    const res = await request(app).post('/api/profile').set(bearer(user.idToken)).send(patient);
    expect(res.status).toBe(200);
    expect((await userDoc(user.uid).get()).data()).toMatchObject({ accountType: 'patient', displayName: patient.displayName, governorate: 'Sfax' });
  });

  it('saves a professional as pending verification', async () => {
    const user = await createUser();
    await request(app).post('/api/profile').set(bearer(user.idToken)).send(professional).expect(200);
    expect((await userDoc(user.uid).get()).data()?.professional).toEqual({ specialty: 3, subSpecialty: 'orthophonie', verificationStatus: 'pending' });
  });

  it.each([
    ['an unknown account type', { ...patient, accountType: 'admin' }],
    ['a missing name', { ...patient, displayName: '  ' }],
    ['a professional without specialty', { ...professional, specialty: undefined }],
    ['a professional without governorate', { ...professional, governorate: '' }],
    ['a specialty out of range', { ...professional, specialty: 6 }],
  ])('rejects %s', async (_label, body) => {
    const user = await createUser();
    expect((await request(app).post('/api/profile').set(bearer(user.idToken)).send(body)).status).toBe(400);
  });

  it('does not let a patient become a professional', async () => {
    const user = await createUser();
    await request(app).post('/api/profile').set(bearer(user.idToken)).send(patient).expect(200);
    const res = await request(app).post('/api/profile').set(bearer(user.idToken)).send(professional);
    expect(res.status).toBe(409);
  });

  it('keeps a verification decided by an admin', async () => {
    const user = await createUser();
    await request(app).post('/api/profile').set(bearer(user.idToken)).send(professional).expect(200);
    await userDoc(user.uid).set({ professional: { verificationStatus: 'verified' } }, { merge: true });
    await request(app).post('/api/profile').set(bearer(user.idToken)).send(professional).expect(200);
    expect((await userDoc(user.uid).get()).data()?.professional.verificationStatus).toBe('verified');
  });
});

describe('GET /api/admin/users', () => {
  it('refuses users without the admin claim', async () => {
    const user = await createUser();
    expect((await request(app).get('/api/admin/users').set(bearer(user.idToken))).status).toBe(403);
  });

  it('refuses an admin claim that is not exactly true', async () => {
    const user = await createUser();
    await getAuth().setCustomUserClaims(user.uid, { admin: 'true' });
    expect((await request(app).get('/api/admin/users').set(bearer(await freshToken(user.email)))).status).toBe(403);
  });

  it('lets an admin list users', async () => {
    const admin = await createUser('admin');
    await getAuth().setCustomUserClaims(admin.uid, { admin: true });
    const token = await freshToken(admin.email);
    await request(app).get('/api/me').set(bearer(token)).expect(200);
    const res = await request(app).get('/api/admin/users').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.users.map((u: { uid: string }) => u.uid)).toContain(admin.uid);
  });
});

// Issue #3: tokens of deleted, disabled or signed-out-everywhere accounts.
describe('revoked accounts', () => {
  // The Auth emulator always checks revocation, so also check that production asks for it.
  it('asks Firebase to check revocation on every request', async () => {
    const user = await createUser();
    const spy = vi.spyOn(getAuth(), 'verifyIdToken');
    try {
      await request(app).get('/api/me').set(bearer(user.idToken)).expect(200);
      expect(spy).toHaveBeenCalledWith(user.idToken, true);
    } finally { spy.mockRestore(); }
  });

  it('rejects the token of a deleted account and does not re-create its data', async () => {
    const user = await createUser();
    await request(app).post('/api/profile').set(bearer(user.idToken)).send(patient).expect(200);
    await getAuth().deleteUser(user.uid);
    await userDoc(user.uid).delete();

    expect((await request(app).get('/api/me').set(bearer(user.idToken))).status).toBe(401);
    expect((await userDoc(user.uid).get()).exists).toBe(false);
  });

  it('rejects the token of a disabled account', async () => {
    const user = await createUser();
    await getAuth().updateUser(user.uid, { disabled: true });
    expect((await request(app).get('/api/me').set(bearer(user.idToken))).status).toBe(401);
  });

  it('rejects a token issued before its sessions were revoked', async () => {
    const user = await createUser();
    await sleep(1100); // revocation has one-second precision
    await getAuth().revokeRefreshTokens(user.uid);
    expect((await request(app).get('/api/me').set(bearer(user.idToken))).status).toBe(401);
  });
});
