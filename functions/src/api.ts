import express, { type NextFunction, type Request, type Response } from 'express';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';

type AuthedRequest = Request & { user: DecodedIdToken };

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
    res.json({ uid: user.uid, email: user.email ?? null, admin: user.admin === true, profile: (await ref.get()).data() });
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
    const text = (value: unknown, max: number) =>
      typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;
    const displayName = text(body.displayName, 80);
    const governorate = text(body.governorate, 40);
    if (!displayName) {
      res.status(400).json({ error: 'displayName' });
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
