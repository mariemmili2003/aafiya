import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

import { createUser, freshToken, resetEmulators, sleep } from './helpers.js';
import { governorates } from '../../apps/web/src/lib/catalog.js';
import { createApi } from '../src/api.js';
import { governorateIds } from '../src/catalog.js';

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

// Issue #10: the banner in Mon espace depends on this.
describe('emailVerified in GET /api/me', () => {
  it('turns true once the address is verified, even with an older token', async () => {
    const user = await createUser();
    expect((await request(app).get('/api/me').set(bearer(user.idToken))).body.emailVerified).toBe(false);
    await getAuth().updateUser(user.uid, { emailVerified: true });
    expect((await request(app).get('/api/me').set(bearer(user.idToken))).body.emailVerified).toBe(true);
  });
});

describe('governorate catalog', () => {
  it('is the same in the API and the web app', () => {
    expect([...governorateIds]).toEqual(governorates.map(g => g.id));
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
    ['an unknown governorate', { ...patient, governorate: 'Paris' }],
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

// Issue #8
describe('PATCH /api/me', () => {
  const signUp = async (profile: Record<string, unknown>) => {
    const user = await createUser();
    await request(app).post('/api/profile').set(bearer(user.idToken)).send(profile).expect(200);
    return user;
  };
  const patch = (token: string, body: Record<string, unknown>) =>
    request(app).patch('/api/me').set(bearer(token)).send(body);

  it('rejects a request without a token', async () => {
    expect((await request(app).patch('/api/me').send({ displayName: 'X' })).status).toBe(401);
  });

  it('saves the name and governorate, in the profile and in Auth', async () => {
    const user = await signUp(patient);
    const res = await patch(user.idToken, { displayName: '  Amira B.  ', governorate: 'Béja' });
    expect(res.status).toBe(200);
    expect(res.body.profile).toMatchObject({ displayName: 'Amira B.', governorate: 'Béja' });
    const me = await request(app).get('/api/me').set(bearer(user.idToken));
    expect(me.body.profile).toMatchObject({ displayName: 'Amira B.', governorate: 'Béja', accountType: 'patient' });
    expect((await getAuth().getUser(user.uid)).displayName).toBe('Amira B.');
  });

  it('changes only the fields that were sent', async () => {
    const user = await signUp(patient);
    await patch(user.idToken, { governorate: 'Tunis' }).expect(200);
    expect((await userDoc(user.uid).get()).data()).toMatchObject({ displayName: patient.displayName, governorate: 'Tunis' });
  });

  it('lets a patient clear the governorate, but not a professional', async () => {
    const user = await signUp(patient);
    expect((await patch(user.idToken, { governorate: null })).body.profile.governorate).toBeNull();
    const pro = await signUp(professional);
    expect((await patch(pro.idToken, { governorate: null })).status).toBe(400);
  });

  it.each([
    ['an unknown governorate', { governorate: 'Paris' }],
    ['a governorate that is not text', { governorate: 7 }],
    ['a blank name', { displayName: '  ' }],
    ['an empty change', {}],
  ])('rejects %s and changes nothing', async (_label, body) => {
    const user = await signUp(patient);
    expect((await patch(user.idToken, body)).status).toBe(400);
    expect((await userDoc(user.uid).get()).data()).toMatchObject({ displayName: patient.displayName, governorate: 'Sfax' });
  });

  it('ignores fields users must not change', async () => {
    const user = await signUp(professional);
    await patch(user.idToken, {
      displayName: 'Dr K', accountType: 'patient', role: 'admin', professional: { verificationStatus: 'verified' },
    }).expect(200);
    const data = (await userDoc(user.uid).get()).data();
    expect(data).toMatchObject({ displayName: 'Dr K', accountType: 'professional', professional: { verificationStatus: 'pending' } });
    expect(data).not.toHaveProperty('role');
  });

  it('refuses an account that has not chosen patient or professional', async () => {
    const user = await createUser();
    expect((await patch(user.idToken, { displayName: 'X' })).status).toBe(409);
  });
});

// Issue #9
describe('DELETE /api/me', () => {
  const file = (uid: string) => getStorage().bucket().file(`users/${uid}/document.pdf`);
  const signUpWithFile = async () => {
    const user = await createUser();
    await request(app).post('/api/profile').set(bearer(user.idToken)).send(patient).expect(200);
    await file(user.uid).save('test', { contentType: 'application/pdf', resumable: false });
    return user;
  };

  it('rejects a request without a token', async () => {
    expect((await request(app).delete('/api/me')).status).toBe(401);
  });

  it('removes the document, the files and the Auth user, and the old token stops working', async () => {
    const user = await signUpWithFile();
    await request(app).delete('/api/me').set(bearer(user.idToken)).expect(200);

    expect((await userDoc(user.uid).get()).exists).toBe(false);
    expect((await file(user.uid).exists())[0]).toBe(false);
    await expect(getAuth().getUser(user.uid)).rejects.toMatchObject({ code: 'auth/user-not-found' });
    expect((await request(app).get('/api/me').set(bearer(user.idToken))).status).toBe(401);
    expect((await userDoc(user.uid).get()).exists).toBe(false);
  });

  it('never touches another account, whatever the request says', async () => {
    const [user, other] = [await signUpWithFile(), await signUpWithFile()];
    // A path that starts with the caller's uid but belongs to someone else.
    const lookalike = file(`${user.uid}x`);
    await lookalike.save('test', { resumable: false });
    await request(app).delete(`/api/me?uid=${other.uid}`).set(bearer(user.idToken)).send({ uid: other.uid }).expect(200);

    expect((await userDoc(other.uid).get()).exists).toBe(true);
    expect((await file(other.uid).exists())[0]).toBe(true);
    expect((await lookalike.exists())[0]).toBe(true);
    expect((await getAuth().getUser(other.uid)).uid).toBe(other.uid);
  });

  it('asks for a new sign-in when the last one is too old', async () => {
    const user = await signUpWithFile();
    const decoded = await getAuth().verifyIdToken(user.idToken);
    const spy = vi.spyOn(getAuth(), 'verifyIdToken').mockResolvedValue({ ...decoded, auth_time: decoded.auth_time - 301 });
    try {
      const res = await request(app).delete('/api/me').set(bearer(user.idToken));
      expect(res.status).toBe(403);
      expect(res.body.error).toBe('recent_login_required');
    } finally { spy.mockRestore(); }
    expect((await userDoc(user.uid).get()).exists).toBe(true);
    expect((await file(user.uid).exists())[0]).toBe(true);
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
