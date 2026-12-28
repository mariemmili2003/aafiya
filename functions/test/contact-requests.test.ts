import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { getAuth } from 'firebase-admin/auth';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';

import { createUser, resetEmulators } from './helpers.js';
import { createApi } from '../src/api.js';
import { IP_LIMIT, USER_LIMIT } from '../src/limits.js';
import { deliver } from '../src/mail.js';

const app = createApi();
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const db = () => getFirestore();
const userDoc = (uid: string) => db().collection('users').doc(uid);
type User = Awaited<ReturnType<typeof createUser>>;

const createPatient = async ({ verified = true } = {}) => {
  const user = await createUser('patient');
  if (verified) await getAuth().updateUser(user.uid, { emailVerified: true });
  await request(app).post('/api/profile').set(bearer(user.idToken))
    .send({ accountType: 'patient', displayName: 'Amira', governorate: 'Sousse' }).expect(200);
  return user;
};
/** Verified and listed, without going through the documents. */
const createPro = async ({ verifiedEmail = true } = {}) => {
  const user = await createUser('pro');
  if (verifiedEmail) await getAuth().updateUser(user.uid, { emailVerified: true });
  await request(app).post('/api/profile').set(bearer(user.idToken))
    .send({ accountType: 'professional', displayName: 'Dr Karim', governorate: 'Sousse', specialty: 2 }).expect(200);
  await request(app).put('/api/professional/profile').set(bearer(user.idToken))
    .send({ bio: 'Kiné', languages: ['fr'], area: 'Sahloul' }).expect(200);
  await userDoc(user.uid).update({ 'professional.verificationStatus': 'verified' });
  await request(app).put('/api/professional/listing').set(bearer(user.idToken)).send({ consent: true }).expect(200);
  return user;
};
const send = (user: User, providerId: string, body: Record<string, unknown> = {}) =>
  request(app).post('/api/requests').set(bearer(user.idToken)).send({ providerId, phone: '20 123 456', message: ' Après 17h ', ...body });
const list = async (user: User) => (await request(app).get('/api/requests').set(bearer(user.idToken)).expect(200)).body.requests;
const answer = (user: User, id: string, status: unknown) =>
  request(app).patch(`/api/requests/${id}`).set(bearer(user.idToken)).send({ status });
const queued = async () => (await db().collection('mail').get()).docs.map(doc => doc.data());

beforeEach(async () => {
  await resetEmulators();
  await db().collection('settings').doc('public').set({ search: true });
  vi.stubEnv('EMAIL_FROM', 'Afiya <test@example.test>');
});
afterEach(() => vi.unstubAllEnvs());

// Issue #23
describe('contact requests', () => {
  it('go from the patient to the professional and back', async () => {
    const [patient, pro] = [await createPatient(), await createPro()];
    await send(patient, pro.uid).expect(200);

    const [received] = await list(pro);
    expect(received).toEqual({
      id: expect.any(String), status: 'pending', phone: '+21620123456', message: 'Après 17h',
      createdAt: expect.any(String), patientName: 'Amira', patientGovernorate: 'Sousse',
    });
    await answer(pro, received.id, 'accepted').expect(200);
    expect(await list(patient)).toEqual([{
      id: received.id, status: 'accepted', phone: '+21620123456', message: 'Après 17h', createdAt: received.createdAt,
      providerId: pro.uid, providerName: 'Dr Karim', specialty: 2, subSpecialty: null,
    }]);
    expect((await answer(pro, received.id, 'declined')).status).toBe(409);
  });

  it('lose the number and the message when declined, and can be sent again', async () => {
    const [patient, pro] = [await createPatient(), await createPro()];
    await send(patient, pro.uid).expect(200);
    const [{ id }] = await list(pro);
    await answer(pro, id, 'declined').expect(200);
    expect((await db().collection('contactRequests').doc(id).get()).data()).toMatchObject({ status: 'declined', phone: null, message: null });
    await send(patient, pro.uid).expect(200);
    expect((await list(pro)).map((item: { status: string }) => item.status)).toEqual(['pending', 'declined']);
  });

  it('need a confirmed email', async () => {
    const [patient, pro] = [await createPatient({ verified: false }), await createPro()];
    const refused = await send(patient, pro.uid);
    expect([refused.status, refused.body.error]).toEqual([403, 'email_not_verified']);
    // Works at once after confirming, with the token issued before it.
    await getAuth().updateUser(patient.uid, { emailVerified: true });
    await send(patient, pro.uid).expect(200);
  });

  it('are only for signed-in patients', async () => {
    const [pro, other] = [await createPro(), await createPro()];
    expect((await request(app).post('/api/requests').send({ providerId: pro.uid, phone: '20123456' })).status).toBe(401);
    expect((await request(app).get('/api/requests')).status).toBe(401);
    const refused = await send(other, pro.uid);
    expect([refused.status, refused.body.error]).toEqual([403, 'patient_only']);
  });

  it('need a listed professional, an open search and a Tunisian number', async () => {
    const [patient, pro] = [await createPatient(), await createPro()];
    expect((await send(patient, 'nobody')).status).toBe(404);
    expect((await send(patient, 'a/b')).status).toBe(400);
    expect((await send(patient, pro.uid, { phone: '' })).body.error).toBe('phone');
    expect((await send(patient, pro.uid, { phone: '+33612345678' })).body.error).toBe('phone');
    await db().collection('settings').doc('public').set({ search: false });
    expect((await send(patient, pro.uid)).status).toBe(404);
  });

  it('are not duplicated, even when sent twice at once', async () => {
    const [patient, pro] = [await createPatient(), await createPro()];
    const statuses = (await Promise.all([send(patient, pro.uid), send(patient, pro.uid)])).map(res => res.status);
    expect(statuses.sort()).toEqual([200, 409]);
    expect(await list(pro)).toHaveLength(1);
  });

  it('stay between the two people', async () => {
    const [patient, pro, otherPatient, otherPro] = [await createPatient(), await createPro(), await createPatient(), await createPro()];
    await send(patient, pro.uid).expect(200);
    const [{ id }] = await list(pro);
    expect(await list(otherPatient)).toEqual([]);
    expect(await list(otherPro)).toEqual([]);
    for (const user of [otherPatient, otherPro, patient]) expect((await answer(user, id, 'accepted')).status).toBe(404);
    for (const user of [otherPatient, otherPro, pro]) {
      expect((await request(app).delete(`/api/requests/${id}`).set(bearer(user.idToken))).status).toBe(404);
    }
    expect((await answer(pro, id, 'pending')).status).toBe(400);
    expect((await list(patient))[0].status).toBe('pending');
  });

  it('can be taken back by the patient', async () => {
    const [patient, pro] = [await createPatient(), await createPro()];
    await send(patient, pro.uid).expect(200);
    const [{ id }] = await list(patient);
    await request(app).delete(`/api/requests/${id}`).set(bearer(patient.idToken)).expect(200);
    expect(await list(pro)).toEqual([]);
  });

  it('are hidden from a professional an admin removed', async () => {
    const [patient, pro] = [await createPatient(), await createPro()];
    await send(patient, pro.uid).expect(200);
    const [{ id }] = await list(pro);
    await userDoc(pro.uid).update({ 'professional.unpublished': true });
    expect(await list(pro)).toEqual([]);
    expect((await answer(pro, id, 'accepted')).status).toBe(404);
  });

  it.each(['patient', 'professional'])('are deleted with the account of the %s, with emails and counters', async who => {
    const [patient, pro] = [await createPatient(), await createPro()];
    await send(patient, pro.uid).expect(200);
    await answer(pro, (await list(pro))[0].id, 'accepted').expect(200);
    const leaving = who === 'patient' ? patient : pro;
    await request(app).delete('/api/me').set(bearer(leaving.idToken)).expect(200);
    expect((await db().collection('contactRequests').get()).empty).toBe(true);
    expect((await queued()).map(mail => mail.uid)).toEqual([who === 'patient' ? pro.uid : patient.uid]);
    expect((await db().collection('rateLimits').doc(`requests_user_${patient.uid}`).get()).exists).toBe(who !== 'patient');
  });

  // The emulator answers without indexes; the real Firestore does not.
  it('have the indexes their lists need', () => {
    const { indexes } = JSON.parse(readFileSync(new URL('../../firestore.indexes.json', import.meta.url), 'utf8')) as
      { indexes: { collectionGroup: string; fields: { fieldPath: string; order: string }[] }[] };
    const available = indexes.filter(index => index.collectionGroup === 'contactRequests').map(index => index.fields);
    for (const fieldPath of ['patientUid', 'providerUid']) {
      expect(available).toContainEqual([{ fieldPath, order: 'ASCENDING' }, { fieldPath: 'createdAt', order: 'DESCENDING' }]);
    }
  });
});

// Issue #25
describe('emails', () => {
  it('tell each side, without any name, service, number or message', async () => {
    const [patient, pro] = [await createPatient(), await createPro()];
    await send(patient, pro.uid).expect(200);
    expect(await queued()).toMatchObject([{ uid: pro.uid, to: pro.email }]);
    await answer(pro, (await list(pro))[0].id, 'accepted').expect(200);
    const mails = await queued();
    expect(mails.map(mail => mail.to).sort()).toEqual([patient.email, pro.email].sort());
    for (const { message } of mails) {
      expect(message.text).toContain('/espace');
      expect(JSON.stringify(message)).not.toMatch(/Amira|Karim|Kin|20123456|17h|accept|refus/i);
    }
  });

  it('only go to confirmed addresses', async () => {
    const [patient, pro] = [await createPatient(), await createPro({ verifiedEmail: false })];
    await send(patient, pro.uid).expect(200);
    expect(await queued()).toEqual([]);
  });

  it('are not queued while emails are off', async () => {
    vi.stubEnv('EMAIL_FROM', '');
    const [patient, pro] = [await createPatient(), await createPro()];
    await send(patient, pro.uid).expect(200);
    expect(await queued()).toEqual([]);
  });

  const queue = async () => {
    const ref = db().collection('mail').doc();
    await ref.set({ uid: 'x', to: 'a@example.test', message: { subject: 'S', text: 'T', html: 'H' } });
    return ref;
  };
  const delivery = async (ref: Awaited<ReturnType<typeof queue>>) => (await ref.get()).data()!.delivery;

  it('are sent once, even if the event comes twice', async () => {
    const [ref, sendMail] = [await queue(), vi.fn().mockResolvedValue({})];
    await Promise.all([deliver(ref, { sendMail }, 'from@example.test', []), deliver(ref, { sendMail }, 'from@example.test', [])]);
    expect(sendMail.mock.calls).toEqual([[{ from: 'from@example.test', to: 'a@example.test', subject: 'S', text: 'T', html: 'H' }]]);
    expect(await delivery(ref)).toMatchObject({ state: 'SUCCESS', attempts: 1, error: null });
  });

  it('are tried again after a passing failure', async () => {
    const [ref, sendMail] = [await queue(), vi.fn().mockRejectedValueOnce(new Error('timeout')).mockResolvedValue({})];
    await deliver(ref, { sendMail }, 'f', [0, 0]);
    expect(await delivery(ref)).toMatchObject({ state: 'SUCCESS', attempts: 2 });
  });

  it('record why they failed, and do not insist after a final refusal', async () => {
    const down = vi.fn().mockRejectedValue(new Error('timeout'));
    const first = await queue();
    await deliver(first, { sendMail: down }, 'f', [0, 0]);
    expect(await delivery(first)).toMatchObject({ state: 'ERROR', attempts: 3, error: 'timeout' });

    const refused = vi.fn().mockRejectedValue(Object.assign(new Error('No such user'), { responseCode: 550 }));
    const second = await queue();
    await deliver(second, { sendMail: refused }, 'f', [0, 0]);
    expect(await delivery(second)).toMatchObject({ state: 'ERROR', attempts: 1, error: 'No such user' });
  });
});

// Issue #26
describe('rate limits', () => {
  const routes = [['requests', 'phone'], ['reports', 'reason']] as const;
  const call = (route: string, user: User, ip = '41.0.0.1') =>
    request(app).post(`/api/${route}`).set(bearer(user.idToken)).set('Fastly-Client-IP', ip).send({ providerId: 'p' });

  it.each(routes)('/api/%s: 429 past the limit of one account, until the window ends', async (route, error) => {
    const [user, other] = [await createUser(), await createUser()];
    for (let index = 0; index < USER_LIMIT.max; index++) expect((await call(route, user, `41.0.0.${index}`)).body.error).toBe(error);
    const refused = await call(route, user, '41.0.1.1');
    expect([refused.status, refused.body.error]).toEqual([429, 'too_many_requests']);
    expect(Number(refused.headers['retry-after'])).toBeGreaterThan(23 * 60 * 60);
    expect((await call(route, other)).status).toBe(400);
    await db().collection('rateLimits').doc(`${route}_user_${user.uid}`).update({ expireAt: Timestamp.fromMillis(Date.now() - 1) });
    expect((await call(route, user)).status).toBe(400);
  });

  it.each(routes)('/api/%s: 429 past the limit of one IP address, across accounts', async route => {
    const [first, second] = [await createUser(), await createUser()];
    await call(route, first);
    const counters = await db().collection('rateLimits').get();
    const byIp = counters.docs.find(doc => doc.id.startsWith(`${route}_ip_`))!;
    expect(byIp.id).not.toContain('41.0.0.1');
    await byIp.ref.update({ count: IP_LIMIT.max });
    expect((await call(route, second)).status).toBe(429);
    expect((await call(route, second, '41.0.0.2')).status).toBe(400);
  });
});
