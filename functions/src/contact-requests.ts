import express from 'express';
import { getAuth } from 'firebase-admin/auth';
import { type DocumentData, FieldValue, type Timestamp, getFirestore } from 'firebase-admin/firestore';

import { rateLimit } from './limits.js';
import { expireSubscriptions, isSearchEnabled, providers } from './listing.js';
import { queueMail } from './mail.js';
import { type AuthedRequest, phoneNumber, requireAuth, text } from './request.js';

/**
 * A patient asks a listed professional to call them back (issues #23, #24).
 * `status` goes pending → accepted or declined. Declining erases the number and the message;
 * the patient can delete the request at any time.
 */
const PAGE_SIZE = 100;

const users = () => getFirestore().collection('users');
const contactRequests = () => getFirestore().collection('contactRequests');

/** The account's address, only if its owner confirmed it: otherwise it may belong to someone else. */
async function confirmedEmail(uid: string) {
  const user = await getAuth().getUser(uid).catch(() => null);
  return user?.emailVerified && user.email ? user.email : null;
}

/** An admin can remove a professional: they must not keep seeing patients' numbers. Same rule in firestore.rules. */
const isActiveProfessional = (profile: DocumentData | undefined) => profile?.accountType === 'professional'
  && profile.professional?.verificationStatus === 'verified' && profile.professional.unpublished !== true;

/** Requests sent or received by this account. */
export async function deleteContactRequests(uid: string) {
  const found = await Promise.all([
    contactRequests().where('patientUid', '==', uid).get(),
    contactRequests().where('providerUid', '==', uid).get(),
  ]);
  await Promise.all(found.flatMap(({ docs }) => docs.map(doc => doc.ref.delete())));
}

export function contactRequestRoutes() {
  const router = express.Router();

  router.post('/requests', requireAuth, rateLimit('requests'), async (req, res) => {
    const { uid } = (req as AuthedRequest).user;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const providerUid = text(body.providerId, 128);
    const phone = phoneNumber(body.phone);
    if (!providerUid || providerUid.includes('/')) {
      res.status(400).json({ error: 'providerId' });
      return;
    }
    if (!phone) {
      res.status(400).json({ error: 'phone' });
      return;
    }
    // Read from Auth, not the token, which can be up to an hour old.
    if (!await confirmedEmail(uid)) {
      res.status(403).json({ error: 'email_not_verified' });
      return;
    }
    const providerEmail = await confirmedEmail(providerUid);
    const searchEnabled = await isSearchEnabled();
    await expireSubscriptions();

    const refusal = await getFirestore().runTransaction(async transaction => {
      const [patient, provider, pending] = await Promise.all([
        transaction.get(users().doc(uid)),
        transaction.get(providers().doc(providerUid)),
        transaction.get(contactRequests().where('patientUid', '==', uid)
          .where('providerUid', '==', providerUid).where('status', '==', 'pending').limit(1)),
      ]);
      const profile = patient.data();
      const listing = provider.data();
      if (profile?.accountType !== 'patient') return { status: 403, error: 'patient_only' };
      if (!searchEnabled || listing?.published !== true) return { status: 404, error: 'not_found' };
      if (!pending.empty) return { status: 409, error: 'already_requested' };
      transaction.create(contactRequests().doc(), {
        patientUid: uid,
        providerUid,
        status: 'pending',
        // Copies: neither side can read the other's profile.
        patientName: profile.displayName,
        patientGovernorate: profile.governorate ?? null,
        providerName: listing.displayName,
        specialty: listing.specialty,
        subSpecialty: listing.subSpecialty ?? null,
        phone,
        message: text(body.message, 500),
        createdAt: FieldValue.serverTimestamp(),
        answeredAt: null,
      });
      queueMail(transaction, providerUid, providerEmail, 'new_request');
      return null;
    });
    if (refusal) {
      res.status(refusal.status).json({ error: refusal.error });
      return;
    }
    res.json({ ok: true });
  });

  // Newest first: the ones a patient sent, or the ones a professional received.
  router.get('/requests', requireAuth, async (req, res) => {
    const { uid } = (req as AuthedRequest).user;
    const profile = (await users().doc(uid).get()).data();
    const received = profile?.accountType === 'professional';
    if (received && !isActiveProfessional(profile)) {
      res.json({ requests: [] });
      return;
    }
    const { docs } = await contactRequests().where(received ? 'providerUid' : 'patientUid', '==', uid)
      .orderBy('createdAt', 'desc').limit(PAGE_SIZE).get();
    res.json({
      requests: docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          status: data.status,
          phone: data.phone,
          message: data.message,
          createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
          ...(received
            ? { patientName: data.patientName, patientGovernorate: data.patientGovernorate }
            : { providerId: data.providerUid, providerName: data.providerName, specialty: data.specialty, subSpecialty: data.subSpecialty }),
        };
      }),
    });
  });

  // The professional accepts or declines, once.
  router.patch('/requests/:id', requireAuth, async (req, res) => {
    const { uid } = (req as AuthedRequest).user;
    const status = (req.body as Record<string, unknown> | undefined)?.status;
    if (status !== 'accepted' && status !== 'declined') {
      res.status(400).json({ error: 'status' });
      return;
    }
    const ref = contactRequests().doc(String(req.params.id));
    const found = (await ref.get()).data();
    const patientEmail = found?.providerUid === uid ? await confirmedEmail(found.patientUid) : null;
    const refusal = await getFirestore().runTransaction(async transaction => {
      const [request, account] = await Promise.all([transaction.get(ref), transaction.get(users().doc(uid))]);
      const data = request.data();
      // Same answer for a missing request and someone else's.
      if (data?.providerUid !== uid || !isActiveProfessional(account.data())) return { status: 404, error: 'not_found' };
      if (data.status !== 'pending') return { status: 409, error: 'already_answered' };
      transaction.update(ref, {
        status,
        answeredAt: FieldValue.serverTimestamp(),
        ...(status === 'declined' && { phone: null, message: null }),
      });
      queueMail(transaction, data.patientUid, patientEmail, 'request_answered');
      return null;
    });
    if (refusal) {
      res.status(refusal.status).json({ error: refusal.error });
      return;
    }
    res.json({ ok: true });
  });

  // The patient takes the request back. It disappears for the professional too.
  router.delete('/requests/:id', requireAuth, async (req, res) => {
    const ref = contactRequests().doc(String(req.params.id));
    if ((await ref.get()).data()?.patientUid !== (req as AuthedRequest).user.uid) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    await ref.delete();
    res.json({ ok: true });
  });

  return router;
}
