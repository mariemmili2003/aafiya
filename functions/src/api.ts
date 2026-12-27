import express, { type NextFunction, type Request, type Response } from 'express';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { logger } from 'firebase-functions';

import { isGovernorate } from './catalog.js';

type AuthedRequest = Request & { user: DecodedIdToken };

/** Deleting an account needs a sign-in at most this old. */
const RECENT_LOGIN_SECONDS = 5 * 60;

/** Trims and caps user text; blank or non-text values become null. */
const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

/**
 * Verifies the Firebase Auth ID token sent as `Authorization: Bearer <token>`.
 * `checkRevoked` also rejects tokens of deleted or disabled accounts and of
 * sessions revoked with revokeRefreshTokens (ID tokens otherwise live 1 hour).
 */
async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    res.status(401).json({ error: 'Missing bearer token' });
    return;
  }
  try {
    (req as AuthedRequest).user = await getAuth().verifyIdToken(token, true);
    next();
  } catch (error) {
    logger.warn('Invalid ID token', error);
    res.status(401).json({ error: 'Invalid token' });
  }
}

/** Use after requireAuth. Allows only users with the `admin` custom claim. */
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if ((req as AuthedRequest).user?.admin !== true) {
    res.status(403).json({ error: 'Admin only' });
    return;
  }
  next();
}

export function createApi() {
  const app = express();
  app.use(express.json());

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
      profile: (await ref.get()).data(),
    });
  });

  // Edits the caller's own name and/or governorate. Other fields are ignored.
  router.patch('/me', requireAuth, async (req, res) => {
    const { user } = req as AuthedRequest;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ref = getFirestore().collection('users').doc(user.uid);
    const accountType = (await ref.get()).data()?.accountType;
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
    await getFirestore().collection('users').doc(user.uid).delete();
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
          subSpecialty: text(body.subSpecialty, 60),
          // Only an admin can change this, after checking the documents.
          verificationStatus: existing?.professional?.verificationStatus ?? 'pending',
        },
      } : {}),
    }, { merge: true });
    res.json({ ok: true });
  });

  // Admin-only routes go under /api/admin. Example: list the most recent users.
  router.get('/admin/users', requireAuth, requireAdmin, async (_req, res) => {
    const snapshot = await getFirestore().collection('users').orderBy('createdAt', 'desc').limit(50).get();
    res.json({ users: snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() })) });
  });

  // Hosting forwards the full path (/api/...), so mount the router there.
  app.use('/api', router);
  return app;
}
