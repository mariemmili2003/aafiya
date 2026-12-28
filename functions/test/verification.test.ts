import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

import { createUser, freshToken, resetEmulators } from './helpers.js';
import { requiredDocuments, spokenLanguages } from '../../apps/web/src/lib/catalog.js';
import { createApi } from '../src/api.js';
import { requiredDocuments as apiDocuments, spokenLanguageIds } from '../src/catalog.js';

const app = createApi();
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const userDoc = (uid: string) => getFirestore().collection('users').doc(uid);
const file = (uid: string, name: string) => getStorage().bucket().file(`verification/${uid}/${name}`);
const upload = (uid: string, name: string, content = '%PDF-1.4 test') =>
  file(uid, name).save(content, { contentType: 'application/pdf', resumable: false });

const signUp = async (profile: Record<string, unknown> = {}) => {
  const user = await createUser();
  await request(app).post('/api/profile').set(bearer(user.idToken))
    .send({ accountType: 'professional', displayName: 'Dr Karim', governorate: 'Sousse', specialty: 2, ...profile }).expect(200);
  return user;
};
const createAdmin = async () => {
  const user = await createUser('admin');
  await getAuth().setCustomUserClaims(user.uid, { admin: true });
  return { ...user, idToken: await freshToken(user.email) };
};
const submit = (token: string) => request(app).post('/api/professional/verification/submit').set(bearer(token));
const signUpAndSubmit = async () => {
  const user = await signUp();
  await upload(user.uid, 'diploma-1');
  await upload(user.uid, 'licence-1');
  await submit(user.idToken).expect(200);
  return user;
};
const decide = (token: string, uid: string, body: Record<string, unknown>) =>
  request(app).post(`/api/admin/verifications/${uid}`).set(bearer(token)).send(body);
const status = async (uid: string) => (await userDoc(uid).get()).data()?.professional.verificationStatus;

beforeEach(resetEmulators);

describe('verification catalogs', () => {
  it('are the same in the API and the web app', () => {
    expect(apiDocuments).toEqual(requiredDocuments);
    expect([...spokenLanguageIds]).toEqual(spokenLanguages.map(language => language.id));
  });
});

// Issue #15
describe('PUT /api/professional/profile', () => {
  const valid = { bio: ' Kiné à Sousse. ', languages: ['ar', 'fr'], area: 'Sahloul', phone: '20 123 456', whatsapp: '' };
  const put = (token: string, body: Record<string, unknown>) =>
    request(app).put('/api/professional/profile').set(bearer(token)).send(body);

  it('saves the profile without touching the verification', async () => {
    const user = await signUp();
    const res = await put(user.idToken, { ...valid, verificationStatus: 'verified' });
    expect(res.status).toBe(200);
    expect(res.body.profile.professional).toEqual({
      specialty: 2, subSpecialty: null, verificationStatus: 'pending',
      bio: 'Kiné à Sousse.', languages: ['ar', 'fr'], area: 'Sahloul', phone: '+21620123456', whatsapp: null,
    });
  });

  it('refuses a patient and a signed-out visitor', async () => {
    const patient = await signUp({ accountType: 'patient' });
    expect((await put(patient.idToken, valid)).status).toBe(403);
    expect((await request(app).put('/api/professional/profile').send(valid)).status).toBe(401);
  });

  it.each([
    ['bio', { bio: ' ' }],
    ['languages', { languages: [] }],
    ['languages', { languages: ['ar', 'klingon'] }],
    ['area', { area: undefined }],
    ['phone', { phone: '+33 6 12 34 56 78' }],
    ['whatsapp', { whatsapp: 'call me' }],
  ])('rejects a wrong %s', async (error, change) => {
    const user = await signUp();
    const res = await put(user.idToken, { ...valid, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(error);
  });
});

// Issue #16
describe('verification documents', () => {
  it('lists the files and removes one before submission', async () => {
    const user = await signUp();
    await upload(user.uid, 'diploma-1');
    const list = () => request(app).get('/api/professional/verification').set(bearer(user.idToken));
    expect((await list()).body).toMatchObject({ status: 'pending', documents: [{ name: 'diploma-1', size: 13 }] });
    await request(app).delete('/api/professional/verification/documents/diploma-1').set(bearer(user.idToken)).expect(200);
    expect((await list()).body.documents).toEqual([]);
  });

  it('says which documents are missing', async () => {
    const user = await signUp();
    await upload(user.uid, 'diploma-1');
    await upload(user.uid, 'identity-1');
    const res = await submit(user.idToken);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'missing_documents', missing: ['licence'] });
    expect(await status(user.uid)).toBe('pending');
  });

  it('asks home help for other documents', async () => {
    const user = await signUp({ specialty: 5 });
    expect((await submit(user.idToken)).body.missing).toEqual(['identity', 'references']);
  });

  it('refuses a file that is not really a PDF, JPEG or PNG', async () => {
    const user = await signUp();
    await upload(user.uid, 'diploma-1');
    await upload(user.uid, 'licence-1', '<html><script>alert(1)</script>');
    const res = await submit(user.idToken);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'invalid_documents', documents: ['licence-1'] });
  });

  it('locks the documents, name and specialty once submitted', async () => {
    const user = await signUpAndSubmit();
    expect(await status(user.uid)).toBe('submitted');
    expect((await submit(user.idToken)).status).toBe(409);
    expect((await request(app).delete('/api/professional/verification/documents/diploma-1').set(bearer(user.idToken))).status).toBe(409);
    expect((await file(user.uid, 'diploma-1').exists())[0]).toBe(true);
    expect((await request(app).patch('/api/me').set(bearer(user.idToken)).send({ displayName: 'Dr Other' })).status).toBe(409);
    await request(app).patch('/api/me').set(bearer(user.idToken)).send({ displayName: 'Dr Karim', governorate: 'Sfax' }).expect(200);
    const profile = { accountType: 'professional', displayName: 'Dr Karim', governorate: 'Sousse', specialty: 0 };
    expect((await request(app).post('/api/profile').set(bearer(user.idToken)).send(profile)).status).toBe(409);
  });

  it('refuses patients', async () => {
    const user = await signUp({ accountType: 'patient' });
    expect((await submit(user.idToken)).status).toBe(403);
    expect((await request(app).get('/api/professional/verification').set(bearer(user.idToken))).status).toBe(403);
  });

  it('are deleted with the account, and so are the decisions about it', async () => {
    const [user, other, admin] = [await signUpAndSubmit(), await signUpAndSubmit(), await createAdmin()];
    await decide(admin.idToken, user.uid, { decision: 'reject', reason: 'Illisible' }).expect(200);
    await decide(admin.idToken, other.uid, { decision: 'approve' }).expect(200);
    await upload(user.uid, 'diploma-1');
    await request(app).delete('/api/me').set(bearer(user.idToken)).expect(200);
    expect((await file(user.uid, 'diploma-1').exists())[0]).toBe(false);
    const log = await getFirestore().collection('auditLog').get();
    expect(log.docs.map(entry => entry.data().uid)).toEqual([other.uid]);
  });
});

// Issue #17
describe('admin verification', () => {
  it('refuses anyone who is not an admin', async () => {
    const user = await signUpAndSubmit();
    const other = await signUp();
    for (const token of [user.idToken, other.idToken]) {
      expect((await request(app).get('/api/admin/verifications').set(bearer(token))).status).toBe(403);
      expect((await request(app).get(`/api/admin/verifications/${user.uid}/documents/diploma-1`).set(bearer(token))).status).toBe(403);
      expect((await decide(token, user.uid, { decision: 'approve' })).status).toBe(403);
    }
    expect(await status(user.uid)).toBe('submitted');
  });

  it('lists submitted requests only and opens their documents', async () => {
    const [user, , admin] = [await signUpAndSubmit(), await signUp(), await createAdmin()];
    const list = await request(app).get('/api/admin/verifications').set(bearer(admin.idToken)).expect(200);
    expect(list.body.verifications).toHaveLength(1);
    expect(list.body.verifications[0]).toMatchObject({ uid: user.uid, displayName: 'Dr Karim', specialty: 2, documents: ['diploma-1', 'licence-1'] });

    const document = await request(app).get(`/api/admin/verifications/${user.uid}/documents/diploma-1`).set(bearer(admin.idToken)).expect(200);
    expect(document.headers['content-type']).toBe('application/pdf');
    expect(document.headers['cache-control']).toBe('private, no-store');
    expect(document.body.toString()).toBe('%PDF-1.4 test');
    expect((await request(app).get(`/api/admin/verifications/${user.uid}/documents/licence-2`).set(bearer(admin.idToken))).status).toBe(404);
  });

  it('approves: verified, logged, documents deleted, and only once', async () => {
    const [user, admin] = [await signUpAndSubmit(), await createAdmin()];
    const res = await decide(admin.idToken, user.uid, { decision: 'approve' });
    expect(res.body).toEqual({ ok: true, documentsDeleted: true });
    expect(await status(user.uid)).toBe('verified');
    expect((await file(user.uid, 'diploma-1').exists())[0]).toBe(false);
    expect((await decide(admin.idToken, user.uid, { decision: 'reject', reason: 'x' })).status).toBe(409);
    const log = await getFirestore().collection('auditLog').get();
    expect(log.docs).toHaveLength(1);
    expect(log.docs[0].data()).toMatchObject({ uid: user.uid, adminUid: admin.uid, decision: 'approve', documents: ['diploma-1', 'licence-1'] });
  });

  it('rejects with a reason the professional can read, then lets them submit again', async () => {
    const [user, admin] = [await signUpAndSubmit(), await createAdmin()];
    expect((await decide(admin.idToken, user.uid, { decision: 'reject', reason: ' ' })).status).toBe(400);
    await decide(admin.idToken, user.uid, { decision: 'reject', reason: 'Diplôme illisible' }).expect(200);
    const mine = await request(app).get('/api/professional/verification').set(bearer(user.idToken));
    expect(mine.body).toEqual({ status: 'rejected', rejectionReason: 'Diplôme illisible', documents: [] });
    await upload(user.uid, 'diploma-1');
    await upload(user.uid, 'licence-1');
    await submit(user.idToken).expect(200);
    expect((await userDoc(user.uid).get()).data()?.professional).not.toHaveProperty('rejectionReason');
  });

  it('does not let an admin decide about their own account', async () => {
    const user = await signUpAndSubmit();
    await getAuth().setCustomUserClaims(user.uid, { admin: true });
    expect((await decide(await freshToken(user.email), user.uid, { decision: 'approve' })).status).toBe(403);
    expect(await status(user.uid)).toBe('submitted');
  });

  it('refuses a request that was never submitted, and an unknown decision', async () => {
    const [user, admin] = [await signUp(), await createAdmin()];
    expect((await decide(admin.idToken, user.uid, { decision: 'approve' })).status).toBe(409);
    expect((await decide(admin.idToken, user.uid, { decision: 'maybe' })).status).toBe(400);
  });
});
