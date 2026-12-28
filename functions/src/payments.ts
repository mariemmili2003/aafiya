import { createHmac, timingSafeEqual } from 'node:crypto';
import express, { type Request } from 'express';
import { type DocumentData, type DocumentReference, FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';

import { rateLimit } from './limits.js';
import { isPaymentRequired, paymentSettings, providers, syncListing, writeListing } from './listing.js';
import { type AuthedRequest, requireAdmin, requireAuth } from './request.js';

/**
 * Subscription of professionals, paid through Flouci (https://docs.flouci.com). While an admin
 * keeps it on, only professionals with `professional.paidUntil` in the future are listed.
 * There is no automatic renewal: each payment adds one month or one year.
 * payments/{id} goes created → paid or failed. Off until the Flouci keys exist: README, "Payments".
 */
const PLANS = { month: 1, year: 12 } as const;
type Plan = keyof typeof PLANS;
const isPlan = (value: unknown): value is Plan => value === 'month' || value === 'year';

/** Free time for the professionals already listed when the subscription is turned on. */
export const GRACE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
/** 1 to 10 000 dinars, in millimes. */
const isPrice = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1_000 && (value as number) <= 10_000_000;
const SIGNATURE_MAX_AGE_SECONDS = 5 * 60;
/** Flouci closes a payment page after two hours at most. */
const PENDING_MS = DAY_MS;

const users = () => getFirestore().collection('users');
const payments = () => getFirestore().collection('payments');
const siteUrl = () => `https://${process.env.GCLOUD_PROJECT ?? 'afiya-bcf77'}.web.app`;

function flouciKeys() {
  const publicKey = process.env.FLOUCI_PUBLIC_KEY?.trim();
  const privateKey = process.env.FLOUCI_PRIVATE_KEY?.trim();
  return publicKey && privateKey ? { publicKey, privateKey } : null;
}

async function flouci(path: string, body?: Record<string, unknown>) {
  const keys = flouciKeys();
  if (!keys) throw new Error('Flouci keys are missing');
  const response = await fetch(`${process.env.FLOUCI_API_URL || 'https://developers.flouci.com/api/v2'}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${keys.publicKey}:${keys.privateKey}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Flouci answered ${response.status}`);
  return (await response.json() as { result?: Record<string, unknown> }).result ?? {};
}

function addMonths(from: Date, months: number) {
  const date = new Date(from);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date;
}

/**
 * Asks Flouci what happened to a payment, and adds the time that was paid for, once. Neither the
 * return to the site nor the webhook is proof of payment: only this is.
 */
async function settle(ref: DocumentReference) {
  const payment = (await ref.get()).data();
  if (!payment?.flouciId || payment.status === 'paid') return;
  const result = await flouci(`/verify_payment/${encodeURIComponent(payment.flouciId)}`);
  if (result.status !== 'SUCCESS') {
    // A failed payment can still be settled later if Flouci changes its answer.
    if (['FAILURE', 'EXPIRED', 'SYSTEM_FAILURE'].includes(result.status as string)) {
      await getFirestore().runTransaction(async transaction => {
        if ((await transaction.get(ref)).data()?.status === 'created') transaction.update(ref, { status: 'failed' });
      });
    }
    return;
  }
  if (result.amount !== payment.amount || result.developer_tracking_id !== ref.id) {
    logger.error('Flouci payment does not match ours', { id: ref.id, amount: result.amount });
    return;
  }
  await getFirestore().runTransaction(async transaction => {
    const current = (await transaction.get(ref)).data();
    if (!current || current.status === 'paid') return;
    const userRef = current.uid ? users().doc(current.uid) : null;
    const profile = userRef ? (await transaction.get(userRef)).data() : undefined;
    const required = await isPaymentRequired(transaction);
    transaction.update(ref, { status: 'paid', paidAt: FieldValue.serverTimestamp() });
    if (!userRef || !profile?.professional) {
      logger.error('Paid by an account that no longer exists: refund it in Flouci', { id: ref.id });
      return;
    }
    const previous = (profile.professional.paidUntil as Timestamp | undefined)?.toMillis() ?? 0;
    const paidUntil = Timestamp.fromDate(addMonths(new Date(Math.max(previous, Date.now())), PLANS[current.plan as Plan]));
    transaction.update(userRef, { 'professional.paidUntil': paidUntil });
    writeListing(transaction, userRef.id, { ...profile, professional: { ...profile.professional, paidUntil } }, required);
  });
}

/** `t=<unix time>,v1=<HMAC-SHA256 of "<t>.<raw body>" with the private key>` */
function isSigned(req: Request) {
  const keys = flouciKeys();
  const [, time, signature] = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(req.get('X-Flouci-Signature') ?? '') ?? [];
  const { rawBody } = req as Request & { rawBody?: Buffer };
  if (!keys || !signature || !rawBody || Math.abs(Date.now() / 1000 - Number(time)) > SIGNATURE_MAX_AGE_SECONDS) return false;
  const expected = createHmac('sha256', keys.privateKey).update(`${time}.`).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

/** Accounting records must outlive the account: they stay, without the link to the person. */
export async function detachPayments(uid: string) {
  const { docs } = await payments().where('uid', '==', uid).get();
  await Promise.all(docs.map(doc => doc.ref.update({ uid: null })));
}

const priceView = (settings: DocumentData | undefined) => ({
  required: settings?.required === true,
  monthPrice: (settings?.monthPrice ?? null) as number | null,
  yearPrice: (settings?.yearPrice ?? null) as number | null,
});

export function paymentRoutes() {
  const router = express.Router();

  // Prices, end of the subscription and past payments. Checks the unfinished ones with Flouci first,
  // in case the webhook is late.
  router.get('/professional/payments', requireAuth, async (req, res) => {
    const { uid } = (req as AuthedRequest).user;
    const mine = async () => (await payments().where('uid', '==', uid).get()).docs
      .sort((a, b) => b.data().createdAt.toMillis() - a.data().createdAt.toMillis());
    const pending = (await mine()).filter(doc => doc.data().status === 'created' && Date.now() - doc.data().createdAt.toMillis() < PENDING_MS);
    await Promise.all(pending.slice(0, 3).map(doc => settle(doc.ref)
      .catch(error => logger.warn('Payment not checked', { id: doc.id, error: String(error) }))));
    const [settings, user, docs] = await Promise.all([paymentSettings().get(), users().doc(uid).get(), mine()]);
    const paidUntil = user.data()?.professional?.paidUntil as Timestamp | undefined;
    res.json({
      ...priceView(settings.data()),
      paidUntil: paidUntil && paidUntil.toMillis() > Date.now() ? paidUntil.toDate().toISOString() : null,
      payments: docs.map(doc => {
        const { plan, amount, status, createdAt } = doc.data();
        return { id: doc.id, plan, amount, status, createdAt: (createdAt as Timestamp).toDate().toISOString() };
      }),
    });
  });

  // Opens a payment page at Flouci. The browser goes to `link`, then comes back to /espace.
  router.post('/professional/payments', requireAuth, rateLimit('payments'), async (req, res) => {
    const { uid } = (req as AuthedRequest).user;
    const plan = (req.body as Record<string, unknown> | undefined)?.plan;
    if (!isPlan(plan)) {
      res.status(400).json({ error: 'plan' });
      return;
    }
    const [settings, user] = await Promise.all([paymentSettings().get(), users().doc(uid).get()]);
    const { required, monthPrice, yearPrice } = priceView(settings.data());
    const amount = plan === 'month' ? monthPrice : yearPrice;
    if (!required || !amount || !flouciKeys()) {
      res.status(409).json({ error: 'payments_off' });
      return;
    }
    // Never take money from someone who cannot be listed.
    const professional = user.data()?.professional;
    if (professional?.verificationStatus !== 'verified' || professional.unpublished === true) {
      res.status(403).json({ error: 'not_verified' });
      return;
    }
    const ref = payments().doc();
    await ref.create({ uid, plan, amount, status: 'created', flouciId: null, createdAt: FieldValue.serverTimestamp() });
    try {
      const result = await flouci('/generate_payment', {
        amount: String(amount),
        success_link: `${siteUrl()}/espace`,
        fail_link: `${siteUrl()}/espace`,
        developer_tracking_id: ref.id,
        accept_card: true,
        webhook: `${siteUrl()}/api/payments/webhook`,
        webhook_version: 2,
      });
      if (typeof result.link !== 'string' || typeof result.payment_id !== 'string') throw new Error('Flouci sent no link');
      await ref.update({ flouciId: result.payment_id });
      res.json({ link: result.link });
    } catch (error) {
      logger.error('Payment not opened', { id: ref.id, error: String(error) });
      await ref.update({ status: 'failed' });
      res.status(502).json({ error: 'provider' });
    }
  });

  // Called by Flouci. Safe to receive twice; an error makes Flouci call again.
  router.post('/payments/webhook', async (req, res) => {
    if (!isSigned(req)) {
      res.status(401).json({ error: 'signature' });
      return;
    }
    const id = (req.body as Record<string, unknown>).developer_tracking_id;
    if (typeof id === 'string' && /^[A-Za-z0-9]{1,50}$/.test(id)) await settle(payments().doc(id));
    res.json({ ok: true });
  });

  router.get('/admin/payments', requireAuth, requireAdmin, async (_req, res) => {
    res.json({ ...priceView((await paymentSettings().get()).data()), configured: flouciKeys() !== null });
  });

  // Sets the prices and turns the subscription on or off, without a deploy.
  router.put('/admin/payments', requireAuth, requireAdmin, async (req, res) => {
    const { required, monthPrice, yearPrice } = (req.body ?? {}) as Record<string, unknown>;
    const invalid = typeof required !== 'boolean' ? 'required' : !isPrice(monthPrice) ? 'monthPrice' : !isPrice(yearPrice) ? 'yearPrice' : null;
    if (invalid) {
      res.status(400).json({ error: invalid });
      return;
    }
    if (required && !flouciKeys()) {
      res.status(409).json({ error: 'not_configured' });
      return;
    }
    const before = (await paymentSettings().get()).data()?.required === true;
    await paymentSettings().set({
      required, monthPrice, yearPrice, updatedBy: (req as AuthedRequest).user.uid, updatedAt: FieldValue.serverTimestamp(),
    });
    if (required && !before) await giveGrace();
    if (!required && before) {
      const { docs } = await users().where('professional.verificationStatus', '==', 'verified').get();
      await Promise.all(docs.map(doc => syncListing(doc.id)));
    }
    res.json({ required, monthPrice, yearPrice, configured: flouciKeys() !== null });
  });

  return router;
}

/** Nobody who was listed for free disappears overnight. */
async function giveGrace() {
  const { docs } = await providers().get();
  const paidUntil = Timestamp.fromMillis(Date.now() + GRACE_DAYS * DAY_MS);
  await Promise.all(docs.map(doc => getFirestore().runTransaction(async transaction => {
    const ref = users().doc(doc.id);
    const profile = (await transaction.get(ref)).data();
    if (profile?.professional && !profile.professional.paidUntil) transaction.update(ref, { 'professional.paidUntil': paidUntil });
  })));
}
