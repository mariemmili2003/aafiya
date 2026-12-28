import { createHash } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';

import type { AuthedRequest } from './request.js';

/** Limits on routes that could be abused (issue #26). Every call counts, refused ones too. */
const HOUR_MS = 60 * 60 * 1000;
export const USER_LIMIT = { max: 10, windowMs: 24 * HOUR_MS };
// Higher than the user limit: Tunisian mobile operators put many people behind one address.
export const IP_LIMIT = { max: 50, windowMs: HOUR_MS };

const ROUTES = ['requests', 'reports', 'payments'] as const;
type Route = typeof ROUTES[number];

const counters = () => getFirestore().collection('rateLimits');
const userCounter = (route: Route, uid: string) => counters().doc(`${route}_user_${uid}`);

/**
 * Firebase Hosting puts the visitor's address in Fastly-Client-IP; its X-Forwarded-For holds
 * Google's own address. A direct call to the function has no Fastly header, and there Google adds
 * the caller at the end of X-Forwarded-For. The Fastly header can be forged on a direct call, so
 * this only slows down abuse from many accounts: the user limit is the one that always holds.
 */
function clientIp(req: Request) {
  return req.get('Fastly-Client-IP')?.trim()
    || req.get('X-Forwarded-For')?.split(',').at(-1)?.trim()
    || req.socket.remoteAddress || 'unknown';
}

/** Use after requireAuth. Answers 429 past the limit of the account or of the IP address. */
export function rateLimit(route: Route) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ipHash = createHash('sha256').update(clientIp(req)).digest('hex');
    const limits = [
      { ref: userCounter(route, (req as AuthedRequest).user.uid), ...USER_LIMIT },
      { ref: counters().doc(`${route}_ip_${ipHash}`), ...IP_LIMIT },
    ];
    const retryAt = await getFirestore().runTransaction(async transaction => {
      const now = Date.now();
      const states = (await transaction.getAll(...limits.map(({ ref }) => ref))).map((snapshot, index) => {
        const data = snapshot.data();
        const expireAt = (data?.expireAt as Timestamp | undefined)?.toMillis() ?? 0;
        // The TTL policy deletes old counters late, so check the time here too.
        return expireAt > now ? { count: data!.count as number, expireAt } : { count: 0, expireAt: now + limits[index].windowMs };
      });
      const blocked = states.filter(({ count }, index) => count >= limits[index].max);
      if (blocked.length) return Math.max(...blocked.map(({ expireAt }) => expireAt));
      states.forEach(({ count, expireAt }, index) => transaction.set(limits[index].ref, {
        count: count + 1, expireAt: Timestamp.fromMillis(expireAt),
      }));
      return null;
    });
    if (retryAt !== null) {
      res.set('Retry-After', String(Math.ceil((retryAt - Date.now()) / 1000)));
      res.status(429).json({ error: 'too_many_requests' });
      return;
    }
    next();
  };
}

export const deleteRateLimits = (uid: string) => Promise.all(ROUTES.map(route => userCounter(route, uid).delete()));
