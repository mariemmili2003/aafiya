import express from 'express';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

import { isGovernorate } from './catalog.js';
import { contactRequestRoutes, deleteContactRequests } from './contact-requests.js';
import { deleteRateLimits } from './limits.js';
import { isSearchEnabled, listingRoutes, syncListing } from './listing.js';
import { deleteMail } from './mail.js';
import { detachPayments, paymentRoutes } from './payments.js';
import { deleteReports, reportRoutes } from './reports.js';
import { type AuthedRequest, requireAdmin, requireAuth, text } from './request.js';
import { deleteVerificationData, isLocked, verificationRoutes } from './verification.js';

/** Deleting an account needs a sign-in at most this old. */
const RECENT_LOGIN_SECONDS = 5 * 60;

export function createApi() {
  const app = express();
  // The payment webhook is signed over the exact bytes. Cloud Functions already sets rawBody.
  app.use(express.json({ verify: (req, _res, body) => { (req as { rawBody?: Buffer }).rawBody ??= body; } }));

  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Returns the caller's profile, creating users/{uid} on first call.
  router.get('/me', requireAuth, async (req, res) => {
    const { user } = req as AuthedRequest;
    const ref = getFirestore().collection('users').doc(user.uid);
    const snapshot = await ref.get();
    if (!snapshot.exists) {
      await ref.set({
        email: user.email ?? null,
        displayName: user.name ?? null,
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    // Read from Auth, not the token: a token issued before the link was opened still says "unverified".
    const { emailVerified } = await getAuth().getUser(user.uid);
    res.json({
      uid: user.uid,
      email: user.email ?? null,
      emailVerified,
      admin: user.admin === true,
      searchEnabled: await isSearchEnabled(),
      profile: (await ref.get()).data(),
    });
  });

  // Edits the caller's own name and/or governorate. Other fields are ignored.
  router.patch('/me', requireAuth, async (req, res) => {
    const { user } = req as AuthedRequest;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ref = getFirestore().collection('users').doc(user.uid);
    const profile = (await ref.get()).data();
    const accountType = profile?.accountType;
    if (!accountType) {
      res.status(409).json({ error: 'profile_incomplete' });
      return;
    }

    const changes: { displayName?: string; governorate?: string | null } = {};
    if (body.displayName !== undefined) {
      const displayName = text(body.displayName, 80);
      if (!displayName) {
        res.status(400).json({ error: 'displayName' });
        return;
      }
      // The documents were checked against this name.
      if (displayName !== profile.displayName && isLocked(profile.professional?.verificationStatus)) {
        res.status(409).json({ error: 'verification_locked' });
        return;
      }
      changes.displayName = displayName;
    }
    if (body.governorate !== undefined) {
      // Patients may clear it; families find professionals by governorate, so they must keep one.
      const cleared = body.governorate === null || body.governorate === '';
      if (cleared ? accountType === 'professional' : !isGovernorate(body.governorate)) {
        res.status(400).json({ error: 'governorate' });
        return;
      }
      changes.governorate = cleared ? null : body.governorate as string;
    }
    if (!Object.keys(changes).length) {
      res.status(400).json({ error: 'empty' });
      return;
    }

    // update() fails on a missing document, so it cannot bring back a deleted profile.
    await ref.update({ ...changes, updatedAt: FieldValue.serverTimestamp() });
    if (accountType === 'professional') await syncListing(user.uid);
    if (changes.displayName) await getAuth().updateUser(user.uid, { displayName: changes.displayName });
    res.json({ profile: (await ref.get()).data() });
  });

  // Deletes the caller's account and everything stored about them. Cannot be undone.
  router.delete('/me', requireAuth, async (req, res) => {
    const { user } = req as AuthedRequest;
    if (Date.now() / 1000 - user.auth_time > RECENT_LOGIN_SECONDS) {
      res.status(403).json({ error: 'recent_login_required' });
      return;
    }
    // The Auth user goes last: if a step fails, they can still sign in and try again.
    // The trailing slash keeps the prefix from matching another uid.
    await getStorage().bucket().deleteFiles({ prefix: `users/${user.uid}/` });
    await deleteVerificationData(user.uid);
    await deleteReports(user.uid);
    await getFirestore().collection('users').doc(user.uid).delete();
    // After the profile, so that nothing can publish it again.
    await syncListing(user.uid);
    // After the profile and the listing, which a new request needs.
    await deleteContactRequests(user.uid);
    await deleteMail(user.uid);
    await detachPayments(user.uid);
    await deleteRateLimits(user.uid);
    // Also ends every session: requireAuth rejects tokens of deleted users.
    await getAuth().deleteUser(user.uid);
    res.json({ ok: true });
  });

  // Completes the profile right after sign-up: patient or professional.
  // The account type is chosen once; professionals start unverified.
  router.post('/profile', requireAuth, async (req, res) => {
    const { user } = req as AuthedRequest;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const accountType = body.accountType;
    if (accountType !== 'patient' && accountType !== 'professional') {
      res.status(400).json({ error: 'accountType' });
      return;
    }
    const displayName = text(body.displayName, 80);
    const governorate = text(body.governorate, 40);
    if (!displayName) {
      res.status(400).json({ error: 'displayName' });
      return;
    }
    if (governorate && !isGovernorate(governorate)) {
      res.status(400).json({ error: 'governorate' });
      return;
    }
    const specialty = Number.isInteger(body.specialty) && (body.specialty as number) >= 0 && (body.specialty as number) < 6
      ? body.specialty as number : null;
    if (accountType === 'professional' && (specialty === null || !governorate)) {
      res.status(400).json({ error: 'professional' });
      return;
    }

    const ref = getFirestore().collection('users').doc(user.uid);
    const snapshot = await ref.get();
    const existing = snapshot.data();
    if (existing?.accountType && existing.accountType !== accountType) {
      res.status(409).json({ error: 'accountType_locked' });
      return;
    }
    const subSpecialty = text(body.subSpecialty, 60);
    const current = existing?.professional;
    // Otherwise someone verified as a physiotherapist could turn into a doctor.
    if (isLocked(current?.verificationStatus) && (displayName !== existing?.displayName
      || specialty !== current.specialty || subSpecialty !== (current.subSpecialty ?? null))) {
      res.status(409).json({ error: 'verification_locked' });
      return;
    }
    await ref.set({
      email: user.email ?? null,
      displayName,
      accountType,
      governorate,
      updatedAt: FieldValue.serverTimestamp(),
      ...(snapshot.exists && existing?.createdAt ? {} : { createdAt: FieldValue.serverTimestamp() }),
      ...(accountType === 'professional' ? {
        professional: {
          specialty,
          subSpecialty,
          // Only an admin can change this, after checking the documents.
          verificationStatus: current?.verificationStatus ?? 'pending',
        },
      } : {}),
    }, { merge: true });
    if (accountType === 'professional') await syncListing(user.uid);
    res.json({ ok: true });
  });

  router.use(verificationRoutes());
  router.use(listingRoutes());
  router.use(reportRoutes());
  router.use(contactRequestRoutes());
  router.use(paymentRoutes());

  // Admin-only routes go under /api/admin. Example: list the most recent users.
  router.get('/admin/users', requireAuth, requireAdmin, async (_req, res) => {
    const snapshot = await getFirestore().collection('users').orderBy('createdAt', 'desc').limit(50).get();
    res.json({ users: snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() })) });
  });

  // Hosting forwards the full path (/api/...), so mount the router there.
  app.use('/api', router);
  return app;
}
