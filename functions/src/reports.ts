import express from 'express';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';

import { rateLimit } from './limits.js';
import { isPaymentRequired, providers, writeListing } from './listing.js';
import { type AuthedRequest, requireAdmin, requireAuth, text } from './request.js';

/** "Report this profile" and what admins do about it (issue #22). */
/** Same ids as `reportReasons` in the web catalog. */
export const REASONS = ['wrong_info', 'impersonation', 'behaviour', 'other'];
const MAX_REPORTS_PER_DAY = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

const users = () => getFirestore().collection('users');
const reports = () => getFirestore().collection('reports');

/** Reports about this account and reports it sent. */
export async function deleteReports(uid: string) {
  const found = await Promise.all([
    reports().where('providerUid', '==', uid).get(),
    reports().where('reporterUid', '==', uid).get(),
  ]);
  await Promise.all(found.flatMap(({ docs }) => docs.map(report => report.ref.delete())));
}

export function reportRoutes() {
  const router = express.Router();

  router.post('/reports', requireAuth, rateLimit('reports'), async (req, res) => {
    const reporterUid = (req as AuthedRequest).user.uid;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const providerUid = text(body.providerId, 128);
    const reason = text(body.reason, 40);
    if (!providerUid || providerUid.includes('/')) {
      res.status(400).json({ error: 'providerId' });
      return;
    }
    if (!reason || !REASONS.includes(reason)) {
      res.status(400).json({ error: 'reason' });
      return;
    }

    // One report per person and profile. It can be sent again once an admin closed it.
    const ref = reports().doc(`${providerUid}_${reporterUid}`);
    const refusal = await getFirestore().runTransaction(async transaction => {
      const [provider, existing, sent] = await Promise.all([
        transaction.get(providers().doc(providerUid)),
        transaction.get(ref),
        transaction.get(reports().where('reporterUid', '==', reporterUid)),
      ]);
      if (provider.data()?.published !== true) return { status: 404, error: 'not_found' };
      if (existing.data()?.status === 'open') return { status: 409, error: 'already_reported' };
      const recent = sent.docs.filter(report => (report.data().createdAt as Timestamp).toMillis() > Date.now() - DAY_MS);
      if (recent.length >= MAX_REPORTS_PER_DAY) return { status: 429, error: 'too_many_reports' };
      transaction.set(ref, {
        providerUid,
        reporterUid,
        reason,
        details: text(body.details, 500),
        status: 'open',
        createdAt: FieldValue.serverTimestamp(),
      });
      return null;
    });
    if (refusal) {
      res.status(refusal.status).json({ error: refusal.error });
      return;
    }
    res.json({ ok: true });
  });

  // Open reports, oldest first, and the profiles an admin took down.
  router.get('/admin/reports', requireAuth, requireAdmin, async (_req, res) => {
    const [open, unpublished] = await Promise.all([
      reports().where('status', '==', 'open').limit(200).get(),
      users().where('professional.unpublished', '==', true).limit(200).get(),
    ]);
    const uids = [...new Set(open.docs.map(report => report.data().providerUid as string))];
    const reported = uids.length ? await getFirestore().getAll(...uids.map(uid => users().doc(uid))) : [];
    const names = new Map(reported.map(profile => [profile.id, profile.data()?.displayName ?? null]));
    res.json({
      reports: open.docs.map(report => {
        const { providerUid, reason, details, createdAt } = report.data();
        return {
          id: report.id, providerUid, displayName: names.get(providerUid), reason, details,
          createdAt: (createdAt as Timestamp).toDate().toISOString(),
        };
      }).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      unpublished: unpublished.docs.map(profile => ({
        uid: profile.id,
        displayName: profile.data().displayName,
        reason: profile.data().professional.unpublishedReason,
      })),
    });
  });

  // Closes a report without touching the profile.
  router.post('/admin/reports/:id/dismiss', requireAuth, requireAdmin, async (req, res) => {
    const ref = reports().doc(String(req.params.id));
    const closed = await getFirestore().runTransaction(async transaction => {
      const report = (await transaction.get(ref)).data();
      if (report?.status !== 'open' || report.providerUid === (req as AuthedRequest).user.uid) return false;
      transaction.update(ref, { status: 'dismissed', closedAt: FieldValue.serverTimestamp() });
      return true;
    });
    if (!closed) {
      res.status(409).json({ error: 'not_open' });
      return;
    }
    res.json({ ok: true });
  });

  // Takes a profile out of the search, or lets it back in. The professional cannot undo it.
  router.post('/admin/providers/:uid', requireAuth, requireAdmin, async (req, res) => {
    const admin = (req as AuthedRequest).user;
    const uid = String(req.params.uid);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const { action } = body;
    const reason = text(body.reason, 500);
    if (action !== 'unpublish' && action !== 'republish') {
      res.status(400).json({ error: 'action' });
      return;
    }
    const unpublish = action === 'unpublish';
    if (unpublish && !reason) {
      res.status(400).json({ error: 'reason' });
      return;
    }
    if (uid === admin.uid) {
      res.status(403).json({ error: 'own_account' });
      return;
    }

    const ref = users().doc(uid);
    const changed = await getFirestore().runTransaction(async transaction => {
      const [snapshot, open, paymentRequired] = await Promise.all([
        transaction.get(ref),
        transaction.get(reports().where('providerUid', '==', uid).where('status', '==', 'open')),
        isPaymentRequired(transaction),
      ]);
      const profile = snapshot.data();
      if (profile?.accountType !== 'professional' || (profile.professional.unpublished === true) === unpublish) return false;
      transaction.update(ref, {
        'professional.unpublished': unpublish ? true : FieldValue.delete(),
        'professional.unpublishedReason': unpublish ? reason : FieldValue.delete(),
      });
      writeListing(transaction, uid, { ...profile, professional: { ...profile.professional, unpublished: unpublish } }, paymentRequired);
      if (unpublish) {
        open.docs.forEach(report => transaction.update(report.ref, { status: 'unpublished', closedAt: FieldValue.serverTimestamp() }));
      }
      transaction.create(getFirestore().collection('auditLog').doc(), {
        type: 'listing', uid, decision: action, reason: unpublish ? reason : null,
        adminUid: admin.uid, at: FieldValue.serverTimestamp(),
      });
      return true;
    });
    if (!changed) {
      res.status(409).json({ error: 'not_changed' });
      return;
    }
    res.json({ ok: true });
  });

  return router;
}
