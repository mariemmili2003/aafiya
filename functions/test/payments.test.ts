import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { getAuth } from 'firebase-admin/auth';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';

import { createUser, freshToken, resetEmulators } from './helpers.js';
import { createApi } from '../src/api.js';
import { GRACE_DAYS } from '../src/payments.js';

const app = createApi();
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const db = () => getFirestore();
const userDoc = (uid: string) => db().collection('users').doc(uid);
type User = Awaited<ReturnType<typeof createUser>>;
const DAY_MS = 24 * 60 * 60 * 1000;
const PRICES = { monthPrice: 30_000, yearPrice: 300_000 };

/** Verified and agreed to be listed. */
const createPro = async (status = 'verified') => {
  const user = await createUser('pro');
  await request(app).post('/api/profile').set(bearer(user.idToken))
    .send({ accountType: 'professional', displayName: 'Dr Karim', governorate: 'Sousse', specialty: 2 }).expect(200);
  await request(app).put('/api/professional/profile').set(bearer(user.idToken))
    .send({ bio: 'Kiné', languages: ['fr'], area: 'Sahloul' }).expect(200);
  await userDoc(user.uid).update({ 'professional.verificationStatus': status });
  await request(app).put('/api/professional/listing').set(bearer(user.idToken)).send({ consent: true }).expect(200);
  return user;
};
const createAdmin = async () => {
  const user = await createUser('admin');
  await getAuth().setCustomUserClaims(user.uid, { admin: true });
  return { ...user, idToken: await freshToken(user.email) };
};
const configure = (admin: User, body: Record<string, unknown>) =>
  request(app).put('/api/admin/payments').set(bearer(admin.idToken)).send(body);
const turnOn = async () => { await configure(await createAdmin(), { required: true, ...PRICES }).expect(200); };
const pay = (user: User, plan: unknown = 'month') =>
  request(app).post('/api/professional/payments').set(bearer(user.idToken)).send({ plan });
const billing = async (user: User) => (await request(app).get('/api/professional/payments').set(bearer(user.idToken)).expect(200)).body;
const found = async () => (await request(app).get('/api/providers?service=2').expect(200)).body.providers.map((p: { id: string }) => p.id);
const onlyPayment = async () => (await db().collection('payments').get()).docs[0];

const webhook = (id: string, { key = 'private', age = 0, tamper = '' } = {}) => {
  const body = JSON.stringify({ event: 'payment.succeeded', event_id: 'e1', payment_id: 'flouci-1', developer_tracking_id: id });
  const time = Math.floor(Date.now() / 1000) - age;
  const signature = createHmac('sha256', key).update(`${time}.${body}`).digest('hex');
  return request(app).post('/api/payments/webhook').set('Content-Type', 'application/json')
    .set('X-Flouci-Signature', `t=${time},v1=${signature}`).send(body + tamper);
};

/** Stands in for Flouci. Every other call goes through. */
const flouci = { opened: [] as { url: string; headers: Record<string, string>; body: Record<string, unknown> }[], verified: 0, result: {} as Record<string, unknown>, down: false };
const realFetch = globalThis.fetch;

beforeEach(async () => {
  await resetEmulators();
  await db().collection('settings').doc('public').set({ search: true });
  vi.stubEnv('FLOUCI_PUBLIC_KEY', 'public');
  vi.stubEnv('FLOUCI_PRIVATE_KEY', 'private');
  Object.assign(flouci, { opened: [], verified: 0, result: { status: 'PENDING' }, down: false });
  vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (!url.startsWith('https://developers.flouci.com/')) return realFetch(input, init);
    if (flouci.down) return new Response('{}', { status: 500 });
    if (url.endsWith('/generate_payment')) {
      flouci.opened.push({ url, headers: init!.headers as Record<string, string>, body: JSON.parse(init!.body as string) });
      return Response.json({ result: { success: true, payment_id: 'flouci-1', link: 'https://checkout.flouci.com/afiya/flouci-1' } });
    }
    flouci.verified++;
    return Response.json({ success: true, result: flouci.result });
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const paidFor = (id: string, amount = 30_000) => ({ status: 'SUCCESS', amount, developer_tracking_id: id });

describe('subscription setting', () => {
  it('is off at first, and listing stays free', async () => {
    const pro = await createPro();
    expect(await found()).toEqual([pro.uid]);
    expect(await billing(pro)).toMatchObject({ required: false, paidUntil: null, payments: [] });
    await pay(pro).expect(409, { error: 'payments_off' });
  });

  it('needs an admin, prices and the Flouci keys', async () => {
    const [pro, admin] = [await createPro(), await createAdmin()];
    await configure(pro, { required: true, ...PRICES }).expect(403);
    await configure(admin, { required: true }).expect(400, { error: 'monthPrice' });
    await configure(admin, { required: true, monthPrice: 30.5, yearPrice: 1_000 }).expect(400, { error: 'monthPrice' });
    await configure(admin, { required: true, monthPrice: 30_000, yearPrice: 1 }).expect(400, { error: 'yearPrice' });
    vi.stubEnv('FLOUCI_PRIVATE_KEY', '');
    await configure(admin, { required: true, ...PRICES }).expect(409, { error: 'not_configured' });
    await configure(admin, { required: false, ...PRICES }).expect(200);
  });

  it('gives free time to the professionals already listed, not to the next ones', async () => {
    const before = await createPro();
    await turnOn();
    const after = await createPro();
    expect(await found()).toEqual([before.uid]);
    const { paidUntil } = await billing(before);
    expect(Math.round((Date.parse(paidUntil) - Date.now()) / DAY_MS)).toBe(GRACE_DAYS);
    expect((await billing(after)).paidUntil).toBeNull();
  });

  it('lists everyone again when turned off', async () => {
    const admin = await createAdmin();
    await configure(admin, { required: true, ...PRICES }).expect(200);
    const pro = await createPro();
    expect(await found()).toEqual([]);
    await configure(admin, { required: false, ...PRICES }).expect(200);
    expect(await found()).toEqual([pro.uid]);
  });
});

describe('paying', () => {
  it('opens a Flouci page, and lists the professional once Flouci confirms', async () => {
    await turnOn();
    const pro = await createPro();
    expect((await pay(pro).expect(200)).body).toEqual({ link: 'https://checkout.flouci.com/afiya/flouci-1' });
    const payment = await onlyPayment();
    expect(flouci.opened[0].headers.Authorization).toBe('Bearer public:private');
    expect(flouci.opened[0].body).toEqual({
      amount: '30000', developer_tracking_id: payment.id, accept_card: true, webhook_version: 2,
      success_link: 'https://demo-afiya.web.app/espace', fail_link: 'https://demo-afiya.web.app/espace',
      webhook: 'https://demo-afiya.web.app/api/payments/webhook',
    });
    // Coming back to the site proves nothing.
    expect((await billing(pro)).payments[0].status).toBe('created');
    expect(await found()).toEqual([]);

    flouci.result = paidFor(payment.id);
    await webhook(payment.id).expect(200);
    expect(await found()).toEqual([pro.uid]);
    const { paidUntil, payments } = await billing(pro);
    expect(payments).toEqual([{ id: payment.id, plan: 'month', amount: 30_000, status: 'paid', createdAt: expect.any(String) }]);
    expect((Date.parse(paidUntil) - Date.now()) / DAY_MS).toBeGreaterThan(27);

    // The same webhook again adds nothing.
    await webhook(payment.id).expect(200);
    expect((await billing(pro)).paidUntil).toBe(paidUntil);
  });

  it('confirms on the next visit when the webhook never came', async () => {
    await turnOn();
    const pro = await createPro();
    await pay(pro, 'year').expect(200);
    flouci.result = paidFor((await onlyPayment()).id, 300_000);
    const { paidUntil } = await billing(pro);
    expect((Date.parse(paidUntil) - Date.now()) / DAY_MS).toBeGreaterThan(364);
    expect(await found()).toEqual([pro.uid]);
  });

  it('adds the new time after the time left', async () => {
    await turnOn();
    const pro = await createPro();
    await userDoc(pro.uid).update({ 'professional.paidUntil': Timestamp.fromMillis(Date.now() + 100 * DAY_MS) });
    await pay(pro).expect(200);
    flouci.result = paidFor((await onlyPayment()).id);
    expect((Date.parse((await billing(pro)).paidUntil) - Date.now()) / DAY_MS).toBeGreaterThan(127);
  });

  it('ignores another amount or another payment', async () => {
    await turnOn();
    const pro = await createPro();
    await pay(pro).expect(200);
    const { id } = await onlyPayment();
    for (const result of [paidFor(id, 100), paidFor('other')]) {
      flouci.result = result;
      await webhook(id).expect(200);
      expect(await billing(pro)).toMatchObject({ paidUntil: null, payments: [{ status: 'created' }] });
    }
  });

  it('records a refused payment', async () => {
    await turnOn();
    const pro = await createPro();
    await pay(pro).expect(200);
    flouci.result = { status: 'FAILURE' };
    expect(await billing(pro)).toMatchObject({ paidUntil: null, payments: [{ status: 'failed' }] });
  });

  it('refuses unsigned, old or changed webhooks', async () => {
    await turnOn();
    const pro = await createPro();
    await pay(pro).expect(200);
    const { id } = await onlyPayment();
    flouci.result = paidFor(id);
    await request(app).post('/api/payments/webhook').send({ developer_tracking_id: id }).expect(401);
    await webhook(id, { key: 'wrong' }).expect(401);
    await webhook(id, { age: 3600 }).expect(401);
    await webhook(id, { tamper: ' ' }).expect(401);
    expect(flouci.verified).toBe(0);
  });

  it('is only for verified professionals, with a known plan', async () => {
    await turnOn();
    await pay(await createPro('pending')).expect(403, { error: 'not_verified' });
    await pay(await createPro(), 'week').expect(400, { error: 'plan' });
    await request(app).post('/api/professional/payments').send({ plan: 'month' }).expect(401);
  });

  it('says so when Flouci is down, and asks it to call back later', async () => {
    await turnOn();
    const pro = await createPro();
    await pay(pro).expect(200);
    const { id } = await onlyPayment();
    flouci.down = true;
    await pay(pro).expect(502, { error: 'provider' });
    await webhook(id).expect(500);
    await billing(pro); // still answers
  });
});

describe('end of the subscription', () => {
  it('removes the professional from the search, the page and the requests', async () => {
    await turnOn();
    const pro = await createPro();
    await pay(pro).expect(200);
    flouci.result = paidFor((await onlyPayment()).id);
    await billing(pro);
    await request(app).get(`/api/providers/${pro.uid}`).expect(200);
    await userDoc(pro.uid).update({ 'professional.paidUntil': Timestamp.fromMillis(Date.now() - 1000) });
    await request(app).get(`/api/providers/${pro.uid}`).expect(404);
    expect(await found()).toEqual([]);
    expect((await billing(pro)).paidUntil).toBeNull();
  });
});

describe('deleting the account', () => {
  it('keeps the payment without the person', async () => {
    await turnOn();
    const pro = await createPro();
    await pay(pro).expect(200);
    await request(app).delete('/api/me').set(bearer(pro.idToken)).expect(200);
    const payment = await onlyPayment();
    expect(payment.data()).toMatchObject({ uid: null, amount: 30_000 });
    flouci.result = paidFor(payment.id);
    await webhook(payment.id).expect(200);
    expect((await payment.ref.get()).data()?.status).toBe('paid');
    expect((await userDoc(pro.uid).get()).exists).toBe(false);
  });
});
