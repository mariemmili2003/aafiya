import express from 'express';
import { type DocumentData, FieldPath, FieldValue, Timestamp, type Transaction, getFirestore } from 'firebase-admin/firestore';

import { REEDUCATION, isGovernorate, reeducationTypeIds, requiredDocuments } from './catalog.js';
import { type AuthedRequest, requireAdmin, requireAuth } from './request.js';

/**
 * Public listing of professionals (issues #18, #19, #21). providers/{uid} is a
 * copy of the public fields of users/{uid}. It exists only while the
 * professional is verified, agreed to be listed, was not unpublished by an
 * admin and, when the subscription is on, has paid (payments.ts), so everything that changes one of these must update it.
 */
const PAGE_SIZE = 12;

const users = () => getFirestore().collection('users');
export const providers = () => getFirestore().collection('providers');
const settings = () => getFirestore().collection('settings').doc('public');

export const paymentSettings = () => getFirestore().collection('settings').doc('payments');
/** Must be read before the transaction writes anything. */
export const isPaymentRequired = async (transaction: Transaction) => (await transaction.get(paymentSettings())).data()?.required === true;

/** What families can see, or null when the profile must not be public. */
function listingOf(profile: DocumentData | undefined, paymentRequired: boolean) {
  const professional = profile?.professional;
  if (professional?.verificationStatus !== 'verified' || professional.listingConsent !== true
    || professional.unpublished === true || !professional.bio) return null;
  const paidUntil = (professional.paidUntil as Timestamp | undefined)?.toMillis() ?? 0;
  if (paymentRequired && paidUntil <= Date.now()) return null;
  return {
    published: true,
    displayName: profile!.displayName as string,
    specialty: professional.specialty as number,
    // Sign-up accepts any text here: only publish types we know.
    subSpecialty: professional.specialty === REEDUCATION && reeducationTypeIds.includes(professional.subSpecialty)
      ? professional.subSpecialty as string : null,
    governorate: profile!.governorate as string,
    bio: professional.bio as string,
    languages: professional.languages as string[],
    area: professional.area as string,
    phone: (professional.phone ?? null) as string | null,
    whatsapp: (professional.whatsapp ?? null) as string | null,
  };
}

/** Publishes, updates or removes the listing, for a profile read in the same transaction. */
export function writeListing(transaction: Transaction, uid: string, profile: DocumentData | undefined, paymentRequired: boolean) {
  const listing = listingOf(profile, paymentRequired);
  if (listing) transaction.set(providers().doc(uid), listing);
  else transaction.delete(providers().doc(uid));
}

/** Brings the listing up to date after users/{uid} was changed or deleted. */
export const syncListing = (uid: string) => getFirestore().runTransaction(async transaction => {
  const profile = (await transaction.get(users().doc(uid))).data();
  writeListing(transaction, uid, profile, await isPaymentRequired(transaction));
});

/**
 * Removes the listings whose subscription ended. Called before every public read instead of on a
 * schedule: each end date is handled once, and the query then finds nothing.
 */
export async function expireSubscriptions() {
  const { docs } = await users().where('professional.paidUntil', '<=', Timestamp.now()).limit(100).get();
  await Promise.all(docs.map(({ ref }) => getFirestore().runTransaction(async transaction => {
    const profile = (await transaction.get(ref)).data();
    const required = await isPaymentRequired(transaction);
    // Renewed or deleted in the meantime.
    if (!(profile?.professional?.paidUntil?.toMillis() <= Date.now())) return;
    transaction.update(ref, { 'professional.paidUntil': FieldValue.delete() });
    writeListing(transaction, ref.id, { ...profile, professional: { ...profile!.professional, paidUntil: undefined } }, required);
  })));
}

/** Off until an admin turns it on, so the search cannot open before its indexes are ready. */
export const isSearchEnabled = async () => (await settings().get()).data()?.search === true;

/** The last result of a page: the next one starts after it. */
const encodeCursor = (name: string, uid: string) => Buffer.from(JSON.stringify([name, uid])).toString('base64url');
function decodeCursor(value: string) {
  try {
    const cursor: unknown = JSON.parse(Buffer.from(value, 'base64url').toString());
    // A document id with a slash, or an empty one, makes Firestore throw.
    return Array.isArray(cursor) && cursor.length === 2 && cursor.every(part => typeof part === 'string')
      && /^[^/]+$/.test(cursor[1]) ? cursor as [string, string] : null;
  } catch {
    return null;
  }
}

export function listingRoutes() {
  const router = express.Router();

  // Search by service, and optionally by type of rééducation and governorate. Public.
  router.get('/providers', async (req, res) => {
    const { service, reeducation, governorate, cursor } = req.query;
    const specialty = typeof service === 'string' && /^\d$/.test(service) ? Number(service) : -1;
    const start = typeof cursor === 'string' && cursor ? decodeCursor(cursor) : null;
    const invalid = !(specialty in requiredDocuments) ? 'service'
      : reeducation && (specialty !== REEDUCATION || !reeducationTypeIds.includes(reeducation as string)) ? 'reeducation'
      : governorate && !isGovernorate(governorate) ? 'governorate'
      : cursor && !start ? 'cursor' : null;
    if (invalid) {
      res.status(400).json({ error: invalid });
      return;
    }
    if (!await isSearchEnabled()) {
      res.json({ enabled: false, providers: [], cursor: null });
      return;
    }

    await expireSubscriptions();
    // Each combination of filters has its index in firestore.indexes.json (a test checks it).
    let query = providers().where('published', '==', true).where('specialty', '==', specialty);
    if (reeducation) query = query.where('subSpecialty', '==', reeducation);
    if (governorate) query = query.where('governorate', '==', governorate);
    query = query.orderBy('displayName').orderBy(FieldPath.documentId());
    if (start) query = query.startAfter(...start);
    // One more than a page tells whether there is a next one.
    const { docs } = await query.limit(PAGE_SIZE + 1).get();
    const page = docs.slice(0, PAGE_SIZE);
    const last = page.at(-1);
    res.json({
      enabled: true,
      // Phone numbers are only on the profile page, so a search does not hand them out in bulk.
      providers: page.map(doc => {
        const { displayName, subSpecialty, governorate: where, bio, languages, area } = doc.data();
        return { id: doc.id, displayName, specialty, subSpecialty, governorate: where, bio, languages, area };
      }),
      cursor: last && docs.length > PAGE_SIZE ? encodeCursor(last.data().displayName, last.id) : null,
    });
  });

  router.get('/providers/:uid', async (req, res) => {
    const { uid } = req.params;
    await expireSubscriptions();
    const listing = !uid.includes('/') && await isSearchEnabled() ? (await providers().doc(uid).get()).data() : undefined;
    if (listing?.published !== true) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    const { published: _published, ...provider } = listing;
    res.json({ provider: { id: uid, ...provider } });
  });

  // The professional agrees to be listed, or withdraws. Withdrawing removes the listing at once.
  router.put('/professional/listing', requireAuth, async (req, res) => {
    const { uid } = (req as AuthedRequest).user;
    const consent = (req.body as Record<string, unknown> | undefined)?.consent;
    if (typeof consent !== 'boolean') {
      res.status(400).json({ error: 'consent' });
      return;
    }
    const ref = users().doc(uid);
    const refusal = await getFirestore().runTransaction(async transaction => {
      const profile = (await transaction.get(ref)).data();
      if (profile?.accountType !== 'professional') return { status: 403, error: 'professional_only' };
      // They must have seen what they agree to publish.
      if (consent && !profile.professional.bio) return { status: 409, error: 'profile_incomplete' };
      const paymentRequired = await isPaymentRequired(transaction);
      transaction.update(ref, {
        'professional.listingConsent': consent,
        'professional.listingConsentAt': FieldValue.serverTimestamp(),
      });
      writeListing(transaction, uid, { ...profile, professional: { ...profile.professional, listingConsent: consent } }, paymentRequired);
      return null;
    });
    if (refusal) {
      res.status(refusal.status).json({ error: refusal.error });
      return;
    }
    res.json({ profile: (await ref.get()).data() });
  });

  router.get('/admin/settings', requireAuth, requireAdmin, async (_req, res) => {
    res.json({ search: await isSearchEnabled() });
  });

  // Turns the search and the public profile pages on or off, without a deploy.
  router.put('/admin/settings', requireAuth, requireAdmin, async (req, res) => {
    const search = (req.body as Record<string, unknown> | undefined)?.search;
    if (typeof search !== 'boolean') {
      res.status(400).json({ error: 'search' });
      return;
    }
    await settings().set({
      search,
      updatedBy: (req as AuthedRequest).user.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
    res.json({ search });
  });

  return router;
}
