import type { NextFunction, Request, Response } from 'express';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { logger } from 'firebase-functions';

export type AuthedRequest = Request & { user: DecodedIdToken };

/** Trims and caps user text; blank or non-text values become null. */
export const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

/** Tunisian number as +216XXXXXXXX; null when empty, undefined when not valid. */
export function phoneNumber(value: unknown) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  const digits = value.replace(/[\s.()-]/g, '').replace(/^(\+|00)216/, '');
  return /^[2-9]\d{7}$/.test(digits) ? `+216${digits}` : undefined;
}

/**
 * Verifies the Firebase Auth ID token sent as `Authorization: Bearer <token>`.
 * `checkRevoked` also rejects tokens of deleted or disabled accounts and of
 * sessions revoked with revokeRefreshTokens (ID tokens otherwise live 1 hour).
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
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
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if ((req as AuthedRequest).user?.admin !== true) {
    res.status(403).json({ error: 'Admin only' });
    return;
  }
  next();
}
