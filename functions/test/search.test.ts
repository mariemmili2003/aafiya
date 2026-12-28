import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { getAuth } from 'firebase-admin/auth';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

import { createUser, freshToken, resetEmulators } from './helpers.js';
import { REEDUCATION, reeducationTypes, reportReasons } from '../../apps/web/src/lib/catalog.js';
import { createApi } from '../src/api.js';
import { REEDUCATION as apiReeducation, reeducationTypeIds } from '../src/catalog.js';
import { REASONS } from '../src/reports.js';

const app = createApi();
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const db = () => getFirestore();
const userDoc = (uid: string) => db().collection('users').doc(uid);
const listing = async (uid: string) => (await db().collection('providers').doc(uid).get()).data();
type User = Awaited<ReturnType<typeof createUser>>;

const publicProfile = { bio: 'Kiné à Sousse.', languages: ['ar', 'fr'], area: 'Sahloul', phone: '20123456', whatsapp: '' };
const signUp = async (profile: Record<string, unknown> = {}) => {
  const user = await createUser();
  await request(app).post('/api/profile').set(bearer(user.idToken))
    .send({ accountType: 'professional', displayName: 'Dr Karim', governorate: 'Sousse', specialty: 2, ...profile }).expect(200);
  return user;
};
const saveProfile = (user: User, change = {}) =>
  request(app).put('/api/professional/profile').set(bearer(user.idToken)).send({ ...publicProfile, ...change });
const consent = (user: User, value: unknown = true) =>
  request(app).put('/api/professional/listing').set(bearer(user.idToken)).send({ consent: value });
const createAdmin = async () => {
  const user = await createUser('admin');
  await getAuth().setCustomUserClaims(user.uid, { admin: true });
  return { ...user, idToken: await freshToken(user.email) };
};
const submitDocuments = async (user: User) => {
  for (const kind of ['diploma', 'licence']) {
    await getStorage().bucket().file(`verification/${user.uid}/${kind}-1`).save('%PDF-1.4', { contentType: 'application/pdf', resumable: false });
  }
  await request(app).post('/api/professional/verification/submit').set(bearer(user.idToken)).expect(200);
};
const decide = (admin: User, uid: string, body: Record<string, unknown>) =>
  request(app).post(`/api/admin/verifications/${uid}`).set(bearer(admin.idToken)).send(body).expect(200);
const moderate = (admin: User, uid: string, body: Record<string, unknown>) =>
  request(app).post(`/api/admin/providers/${uid}`).set(bearer(admin.idToken)).send(body);
const report = (user: User, providerId: string, body: Record<string, unknown> = {}) =>
  request(app).post('/api/reports').set(bearer(user.idToken)).send({ providerId, reason: 'wrong_info', ...body });
const adminReports = async (admin: User) =>
  (await request(app).get('/api/admin/reports').set(bearer(admin.idToken)).expect(200)).body;

/** A listed professional, verified without going through the documents. */
const signUpListed = async (profile: Record<string, unknown> = {}) => {
  const user = await signUp(profile);
  await saveProfile(user).expect(200);
  await userDoc(user.uid).update({ 'professional.verificationStatus': 'verified' });
  await consent(user).expect(200);
  return user;
};
const turnSearchOn = () => db().collection('settings').doc('public').set({ search: true });
const search = (query: Record<string, unknown>) => request(app).get('/api/providers').query(query);

beforeEach(async () => {
  await resetEmulators();
  await turnSearchOn();
});

// Issue #18
describe('public listing', () => {
  it('appears on approval, with public fields only', async () => {
    const [user, admin] = [await signUp(), await createAdmin()];
    await saveProfile(user).expect(200);
    await consent(user).expect(200);
    expect(await listing(user.uid)).toBeUndefined();
    await submitDocuments(user);
    expect(await listing(user.uid)).toBeUndefined();
    await decide(admin, user.uid, { decision: 'approve' });
    expect(await listing(user.uid)).toEqual({
      published: true, displayName: 'Dr Karim', specialty: 2, subSpecialty: null, governorate: 'Sousse',
      bio: 'Kiné à Sousse.', languages: ['ar', 'fr'], area: 'Sahloul', phone: '+21620123456', whatsapp: null,
    });
  });

  it('never shows a refused professional', async () => {
    const [user, admin] = [await signUp(), await createAdmin()];
    await saveProfile(user).expect(200);
    await consent(user).expect(200);
    await submitDocuments(user);
    await decide(admin, user.uid, { decision: 'reject', reason: 'Illisible' });
    expect(await listing(user.uid)).toBeUndefined();
  });

  it('never shows a verified professional who did not agree', async () => {
    const [user, admin] = [await signUp(), await createAdmin()];
    await saveProfile(user).expect(200);
    await submitDocuments(user);
    await decide(admin, user.uid, { decision: 'approve' });
    await saveProfile(user, { area: 'Sfax' }).expect(200);
    expect(await listing(user.uid)).toBeUndefined();
    expect((await search({ service: 2 })).body.providers).toEqual([]);
  });

  it('disappears when consent is withdrawn', async () => {
    const user = await signUpListed();
    expect(await listing(user.uid)).toBeDefined();
    const res = await consent(user, false).expect(200);
    expect(res.body.profile.professional.listingConsent).toBe(false);
    expect(await listing(user.uid)).toBeUndefined();
  });

  it('follows every change to the profile', async () => {
    const user = await signUpListed();
    await saveProfile(user, { area: 'Khezama', phone: '' }).expect(200);
    await request(app).patch('/api/me').set(bearer(user.idToken)).send({ governorate: 'Sfax' }).expect(200);
    expect(await listing(user.uid)).toMatchObject({ area: 'Khezama', phone: null, governorate: 'Sfax' });
    await request(app).post('/api/profile').set(bearer(user.idToken))
      .send({ accountType: 'professional', displayName: 'Dr Karim', governorate: 'Tunis', specialty: 2 }).expect(200);
    expect(await listing(user.uid)).toMatchObject({ governorate: 'Tunis' });
  });

  it('is deleted with the account, and so are the reports', async () => {
    const [user, other, patient] = [await signUpListed(), await signUpListed(), await createUser()];
    await report(patient, user.uid).expect(200);
    await report(user, other.uid).expect(200);
    await report(patient, other.uid).expect(200);
    await request(app).delete('/api/me').set(bearer(user.idToken)).expect(200);
    expect(await listing(user.uid)).toBeUndefined();
    const left = await db().collection('reports').get();
    expect(left.docs.map(doc => doc.id)).toEqual([`${other.uid}_${patient.uid}`]);
  });

  it('needs a completed profile, a professional and a clear answer', async () => {
    const user = await signUp();
    expect((await consent(user)).body.error).toBe('profile_incomplete');
    expect((await consent(user, 'yes')).status).toBe(400);
    expect((await consent(await signUp({ accountType: 'patient' }))).status).toBe(403);
    expect((await request(app).put('/api/professional/listing').send({ consent: true })).status).toBe(401);
  });

  it('only publishes a known type of rééducation', async () => {
    const [known, unknown] = [
      await signUpListed({ specialty: 3, subSpecialty: 'orthophonie' }),
      await signUpListed({ specialty: 3, subSpecialty: 'Meilleur de Tunis' }),
    ];
    expect((await listing(known.uid))?.subSpecialty).toBe('orthophonie');
    expect((await listing(unknown.uid))?.subSpecialty).toBeNull();
  });
});

// Issue #19
describe('GET /api/providers', () => {
  const seed = (id: string, change: Record<string, unknown> = {}) => db().collection('providers').doc(id).set({
    published: true, displayName: id, specialty: 3, subSpecialty: 'orthophonie', governorate: 'Sousse',
    bio: 'Bio', languages: ['ar'], area: 'Centre', phone: '+21620123456', whatsapp: null, ...change,
  });
  const ids = async (query: Record<string, unknown>) =>
    (await search(query).expect(200)).body.providers.map((provider: { id: string }) => provider.id);

  it('has the same types of rééducation as the web app', () => {
    expect([...reeducationTypeIds]).toEqual(reeducationTypes.map(type => type.id));
    expect(apiReeducation).toBe(REEDUCATION);
  });

  it('filters by service, type of rééducation and governorate, signed in or not', async () => {
    await Promise.all([
      seed('a'), seed('b', { governorate: 'Sfax' }), seed('c', { subSpecialty: null }),
      seed('d', { specialty: 0, subSpecialty: null }), seed('e', { published: false }),
    ]);
    expect(await ids({ service: 3 })).toEqual(['a', 'b', 'c']);
    expect(await ids({ service: 3, reeducation: 'orthophonie' })).toEqual(['a', 'b']);
    expect(await ids({ service: 3, governorate: 'Sousse' })).toEqual(['a', 'c']);
    expect(await ids({ service: 3, reeducation: 'orthophonie', governorate: 'Sfax' })).toEqual(['b']);
    expect(await ids({ service: 0, reeducation: '', governorate: '' })).toEqual(['d']);
    expect(await ids({ service: 5 })).toEqual([]);
  });

  it('goes through every page once, even with identical names', async () => {
    const all = Array.from({ length: 30 }, (_, index) => `p${String(index).padStart(2, '0')}`);
    await Promise.all(all.map(id => seed(id, { displayName: 'Dr Karim' })));
    const seen: string[] = [];
    const sizes: number[] = [];
    let cursor: string | null = null;
    do {
      const { body }: { body: { providers: { id: string }[]; cursor: string | null } } = await search({ service: 3, ...(cursor ? { cursor } : {}) }).expect(200);
      seen.push(...body.providers.map(provider => provider.id));
      sizes.push(body.providers.length);
      cursor = body.cursor;
    } while (cursor);
    expect(sizes).toEqual([12, 12, 6]);
    expect(seen).toEqual(all);
  });

  it('keeps phone numbers for the profile page', async () => {
    await seed('a');
    expect((await search({ service: 3 })).body.providers[0]).not.toHaveProperty('phone');
    const profile = await request(app).get('/api/providers/a').expect(200);
    expect(profile.body.provider).toMatchObject({ id: 'a', phone: '+21620123456', whatsapp: null });
    expect(profile.body.provider).not.toHaveProperty('published');
  });

  it.each([
    ['service', {}],
    ['service', { service: 6 }],
    ['service', { service: 'x' }],
    ['reeducation', { service: 3, reeducation: 'magie' }],
    ['reeducation', { service: 2, reeducation: 'orthophonie' }],
    ['governorate', { service: 3, governorate: 'Paris' }],
    ['cursor', { service: 3, cursor: 'nonsense' }],
    ['cursor', { service: 3, cursor: Buffer.from('["a","b/c"]').toString('base64url') }],
  ])('rejects a wrong %s', async (error, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(error);
  });

  it('says "not found" for a profile that is not published', async () => {
    await seed('hidden', { published: false });
    const pending = await signUp();
    for (const id of ['hidden', 'nobody', pending.uid, 'a%2Fb']) {
      expect((await request(app).get(`/api/providers/${id}`)).status).toBe(404);
    }
  });

  // The emulator answers without indexes; the real Firestore does not.
  it('has an index for every combination of filters', () => {
    const { indexes } = JSON.parse(readFileSync(new URL('../../firestore.indexes.json', import.meta.url), 'utf8')) as
      { indexes: { collectionGroup: string; fields: { fieldPath: string; order: string }[] }[] };
    const available = indexes.filter(index => index.collectionGroup === 'providers')
      .map(index => index.fields.map(field => `${field.fieldPath} ${field.order}`).join());
    for (const filters of [[], ['governorate'], ['subSpecialty'], ['subSpecialty', 'governorate']]) {
      const fields = ['published', 'specialty', ...filters, 'displayName'];
      expect(available).toContain(fields.map(field => `${field} ASCENDING`).join());
    }
  });
});

// Issue #20
describe('search setting', () => {
  const set = (token: string, value: unknown) =>
    request(app).put('/api/admin/settings').set(bearer(token)).send({ search: value });

  it('is off until an admin turns it on', async () => {
    await db().collection('settings').doc('public').delete();
    const [user, admin] = [await signUpListed(), await createAdmin()];
    const enabled = async () => (await request(app).get('/api/me').set(bearer(user.idToken))).body.searchEnabled;
    expect((await search({ service: 2 })).body).toEqual({ enabled: false, providers: [], cursor: null });
    expect((await request(app).get(`/api/providers/${user.uid}`)).status).toBe(404);
    expect(await enabled()).toBe(false);

    await set(admin.idToken, true).expect(200);
    expect((await search({ service: 2 })).body).toMatchObject({ enabled: true, providers: [{ id: user.uid }] });
    expect(await enabled()).toBe(true);

    await set(admin.idToken, false).expect(200);
    expect((await search({ service: 2 })).body.enabled).toBe(false);
  });

  it('is only for admins', async () => {
    const [user, admin] = [await createUser(), await createAdmin()];
    expect((await set(user.idToken, false)).status).toBe(403);
    expect((await request(app).get('/api/admin/settings').set(bearer(user.idToken))).status).toBe(403);
    expect((await set(admin.idToken, 'off')).status).toBe(400);
    expect((await request(app).get('/api/admin/settings').set(bearer(admin.idToken))).body).toEqual({ search: true });
  });
});

// Issue #22
describe('reports', () => {
  it('have the same reasons as the web app, in both languages', () => {
    expect(Object.keys(reportReasons.fr)).toEqual(REASONS);
    expect(Object.keys(reportReasons.ar)).toEqual(REASONS);
  });

  it('reach the admin, once per person and profile', async () => {
    const [user, patient, admin] = [await signUpListed(), await createUser(), await createAdmin()];
    await report(patient, user.uid, { details: ' Mauvais numéro ' }).expect(200);
    expect((await report(patient, user.uid)).status).toBe(409);
    const { reports } = await adminReports(admin);
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({ providerUid: user.uid, displayName: 'Dr Karim', reason: 'wrong_info', details: 'Mauvais numéro' });
    expect(reports[0]).not.toHaveProperty('reporterUid');
  });

  it('need a signed-in user, a listed profile and a known reason', async () => {
    const [user, pending, patient] = [await signUpListed(), await signUp(), await createUser()];
    expect((await request(app).post('/api/reports').send({ providerId: user.uid, reason: 'other' })).status).toBe(401);
    expect((await report(patient, pending.uid)).status).toBe(404);
    expect((await report(patient, 'a/b')).status).toBe(400);
    expect((await report(patient, user.uid, { reason: 'because' })).status).toBe(400);
  });

  it('are limited to 5 a day', async () => {
    const patient = await createUser();
    await Promise.all(Array.from({ length: 6 }, (_, index) => db().collection('providers').doc(`p${index}`).set({ published: true })));
    for (let index = 0; index < 5; index++) await report(patient, `p${index}`).expect(200);
    expect((await report(patient, 'p5')).status).toBe(429);
    await db().collection('reports').doc(`p0_${patient.uid}`).update({ createdAt: Timestamp.fromMillis(Date.now() - 25 * 60 * 60 * 1000) });
    await report(patient, 'p5').expect(200);
  });

  it('can be dismissed, then sent again', async () => {
    const [user, patient, admin] = [await signUpListed(), await createUser(), await createAdmin()];
    await report(patient, user.uid).expect(200);
    const dismiss = () => request(app).post(`/api/admin/reports/${user.uid}_${patient.uid}/dismiss`).set(bearer(admin.idToken));
    await dismiss().expect(200);
    expect((await dismiss()).status).toBe(409);
    expect((await adminReports(admin)).reports).toEqual([]);
    expect(await listing(user.uid)).toBeDefined();
    await report(patient, user.uid).expect(200);
  });

  it('let an admin unpublish a profile, which only an admin can undo', async () => {
    const [user, patient, admin] = [await signUpListed(), await createUser(), await createAdmin()];
    await report(patient, user.uid).expect(200);
    expect((await moderate(admin, user.uid, { action: 'unpublish' })).status).toBe(400);
    await moderate(admin, user.uid, { action: 'unpublish', reason: 'Numéro faux' }).expect(200);
    expect((await search({ service: 2 })).body.providers).toEqual([]);
    expect(await adminReports(admin)).toEqual({ reports: [], unpublished: [{ uid: user.uid, displayName: 'Dr Karim', reason: 'Numéro faux' }] });

    await consent(user, false).expect(200);
    await consent(user, true).expect(200);
    await saveProfile(user).expect(200);
    expect(await listing(user.uid)).toBeUndefined();

    await moderate(admin, user.uid, { action: 'republish' }).expect(200);
    expect(await listing(user.uid)).toBeDefined();
    expect((await userDoc(user.uid).get()).data()?.professional).not.toHaveProperty('unpublishedReason');
    expect((await moderate(admin, user.uid, { action: 'republish' })).status).toBe(409);
    const log = await db().collection('auditLog').where('uid', '==', user.uid).get();
    expect(log.docs.map(entry => entry.data().decision).sort()).toEqual(['republish', 'unpublish']);
  });

  it('are only handled by admins, and never about themselves', async () => {
    const [user, patient] = [await signUpListed(), await createUser()];
    await report(patient, user.uid).expect(200);
    expect((await moderate(patient, user.uid, { action: 'unpublish', reason: 'x' })).status).toBe(403);
    expect((await request(app).get('/api/admin/reports').set(bearer(patient.idToken))).status).toBe(403);
    expect((await request(app).post(`/api/admin/reports/${user.uid}_${patient.uid}/dismiss`).set(bearer(patient.idToken))).status).toBe(403);
    await getAuth().setCustomUserClaims(user.uid, { admin: true });
    const self = { ...user, idToken: await freshToken(user.email) };
    expect((await moderate(self, user.uid, { action: 'unpublish', reason: 'x' })).status).toBe(403);
    expect((await request(app).post(`/api/admin/reports/${user.uid}_${patient.uid}/dismiss`).set(bearer(self.idToken))).status).toBe(409);
  });
});
