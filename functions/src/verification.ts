import express, { type Request, type Response } from 'express';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { logger } from 'firebase-functions';

import { requiredDocuments, spokenLanguageIds } from './catalog.js';
import { syncListing, writeListing } from './listing.js';
import { type AuthedRequest, requireAdmin, requireAuth, text } from './request.js';

/**
 * Verification of professionals. `professional.verificationStatus` goes
 * pending → submitted → verified, or → rejected → submitted again.
 */
type SubmittedDocument = { name: string; contentType: string };

const users = () => getFirestore().collection('users');
const auditLog = () => getFirestore().collection('auditLog');
const folder = (uid: string) => `verification/${uid}/`;

/** Same names as in storage.rules. */
const DOCUMENT_NAME = /^(diploma|licence|identity|references)-[1-3]$/;

/** What was checked (name, specialty) must not change while under review or once verified. */
export const isLocked = (status: unknown) => status === 'submitted' || status === 'verified';

/** Files and decisions about one account. The trailing slash keeps the prefix from matching another uid. */
export async function deleteVerificationData(uid: string) {
  await getStorage().bucket().deleteFiles({ prefix: folder(uid) });
  const entries = await auditLog().where('uid', '==', uid).get();
  await Promise.all(entries.docs.map(entry => entry.ref.delete()));
}

/** The real type, from the first bytes: the type sent by the browser can be anything. */
function sniff(bytes: Buffer) {
  if (bytes.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

async function listDocuments(uid: string) {
  const [files] = await getStorage().bucket().getFiles({ prefix: folder(uid) });
  return files
    .map(file => ({ file, name: file.name.slice(folder(uid).length) }))
    .filter(({ name }) => DOCUMENT_NAME.test(name));
}

/** Tunisian number as +216XXXXXXXX; null when empty, undefined when not valid. */
function phoneNumber(value: unknown) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return undefined;
  const digits = value.replace(/[\s.()-]/g, '').replace(/^(\+|00)216/, '');
  return /^[2-9]\d{7}$/.test(digits) ? `+216${digits}` : undefined;
}

/** The caller's profile, or null after answering 403 when they are not a professional. */
async function professionalProfile(req: Request, res: Response) {
  const profile = (await users().doc((req as AuthedRequest).user.uid).get()).data();
  if (profile?.accountType === 'professional') return profile;
  res.status(403).json({ error: 'professional_only' });
  return null;
}

export function verificationRoutes() {
  const router = express.Router();

  // Saves what families will read about a professional. Replaces the previous values.
  router.put('/professional/profile', requireAuth, async (req, res) => {
    if (!await professionalProfile(req, res)) return;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const bio = text(body.bio, 600);
    const area = text(body.area, 160);
    const languages = Array.isArray(body.languages) ? [...new Set(body.languages)] : [];
    const phone = phoneNumber(body.phone);
    const whatsapp = phoneNumber(body.whatsapp);
    const invalid = !bio ? 'bio'
      : !languages.length || !languages.every(id => spokenLanguageIds.includes(id)) ? 'languages'
      : !area ? 'area'
      : phone === undefined ? 'phone'
      : whatsapp === undefined ? 'whatsapp' : null;
    if (invalid) {
      res.status(400).json({ error: invalid });
      return;
    }
    const ref = users().doc((req as AuthedRequest).user.uid);
    await ref.update({
      'professional.bio': bio,
      'professional.area': area,
      'professional.languages': languages,
      'professional.phone': phone,
      'professional.whatsapp': whatsapp,
      updatedAt: FieldValue.serverTimestamp(),
    });
    await syncListing(ref.id);
    res.json({ profile: (await ref.get()).data() });
  });

  router.get('/professional/verification', requireAuth, async (req, res) => {
    const profile = await professionalProfile(req, res);
    if (!profile) return;
    const documents = await listDocuments((req as AuthedRequest).user.uid);
    res.json({
      status: profile.professional.verificationStatus,
      rejectionReason: profile.professional.rejectionReason ?? null,
      documents: documents.map(({ name, file }) => ({ name, size: Number(file.metadata.size) })),
    });
  });

  // Removes a file added by mistake, as long as nothing was submitted.
  router.delete('/professional/verification/documents/:name', requireAuth, async (req, res) => {
    const profile = await professionalProfile(req, res);
    if (!profile) return;
    if (isLocked(profile.professional.verificationStatus)) {
      res.status(409).json({ error: 'verification_locked' });
      return;
    }
    const name = String(req.params.name);
    if (!DOCUMENT_NAME.test(name)) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    await getStorage().bucket().file(folder((req as AuthedRequest).user.uid) + name).delete({ ignoreNotFound: true });
    res.json({ ok: true });
  });

  router.post('/professional/verification/submit', requireAuth, async (req, res) => {
    const profile = await professionalProfile(req, res);
    if (!profile) return;
    const { uid } = (req as AuthedRequest).user;
    const required = requiredDocuments[profile.professional.specialty] ?? [];
    const files = (await listDocuments(uid)).filter(({ name }) => required.includes(name.split('-')[0]));
    const missing = required.filter(kind => !files.some(({ name }) => name.startsWith(`${kind}-`)));
    if (!required.length || missing.length) {
      res.status(400).json({ error: 'missing_documents', missing });
      return;
    }
    const documents = await Promise.all(files.map(async ({ name, file }) => {
      const [bytes] = await file.download({ start: 0, end: 7 });
      return { name, contentType: sniff(bytes) };
    }));
    const unreadable = documents.filter(document => !document.contentType).map(document => document.name);
    if (unreadable.length) {
      res.status(400).json({ error: 'invalid_documents', documents: unreadable });
      return;
    }

    const ref = users().doc(uid);
    const submitted = await getFirestore().runTransaction(async transaction => {
      const current = (await transaction.get(ref)).data()?.professional;
      // The specialty decides which documents are needed: it must still be the one checked above.
      if (!current || isLocked(current.verificationStatus) || current.specialty !== profile.professional.specialty) return false;
      transaction.update(ref, {
        'professional.verificationStatus': 'submitted',
        'professional.submittedAt': FieldValue.serverTimestamp(),
        'professional.documents': documents,
        'professional.rejectionReason': FieldValue.delete(),
      });
      return true;
    });
    if (!submitted) {
      res.status(409).json({ error: 'verification_locked' });
      return;
    }
    res.json({ profile: (await ref.get()).data() });
  });

  // Requests waiting for a decision, oldest first.
  router.get('/admin/verifications', requireAuth, requireAdmin, async (_req, res) => {
    const snapshot = await users().where('professional.verificationStatus', '==', 'submitted').limit(200).get();
    const verifications = snapshot.docs.map(doc => {
      const { displayName, email, governorate, professional } = doc.data();
      return {
        uid: doc.id, displayName, email, governorate,
        specialty: professional.specialty,
        subSpecialty: professional.subSpecialty ?? null,
        documents: (professional.documents as SubmittedDocument[]).map(document => document.name),
        submittedAt: (professional.submittedAt as Timestamp).toDate().toISOString(),
      };
    });
    res.json({ verifications: verifications.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)) });
  });

  // Sent through the API instead of a Storage download link, which would work for anyone who has it.
  router.get('/admin/verifications/:uid/documents/:name', requireAuth, requireAdmin, async (req, res) => {
    const uid = String(req.params.uid);
    const professional = (await users().doc(uid).get()).data()?.professional;
    const document = professional?.verificationStatus === 'submitted'
      && (professional.documents as SubmittedDocument[]).find(({ name }) => name === req.params.name);
    if (!document) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    const [bytes] = await getStorage().bucket().file(folder(uid) + document.name).download();
    res.set({
      'Content-Type': document.contentType,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    }).send(bytes);
  });

  // Approves or rejects a request. Decisions are logged and the documents deleted (issue #14).
  router.post('/admin/verifications/:uid', requireAuth, requireAdmin, async (req, res) => {
    const admin = (req as AuthedRequest).user;
    const uid = String(req.params.uid);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const { decision } = body;
    const reason = text(body.reason, 500);
    if (decision !== 'approve' && decision !== 'reject') {
      res.status(400).json({ error: 'decision' });
      return;
    }
    if (decision === 'reject' && !reason) {
      res.status(400).json({ error: 'reason' });
      return;
    }
    if (uid === admin.uid) {
      res.status(403).json({ error: 'own_account' });
      return;
    }

    const ref = users().doc(uid);
    const decided = await getFirestore().runTransaction(async transaction => {
      const profile = (await transaction.get(ref)).data();
      const professional = profile?.professional;
      if (professional?.verificationStatus !== 'submitted') return false;
      const verificationStatus = decision === 'approve' ? 'verified' : 'rejected';
      transaction.update(ref, {
        'professional.verificationStatus': verificationStatus,
        'professional.decidedAt': FieldValue.serverTimestamp(),
        'professional.documents': FieldValue.delete(),
        'professional.rejectionReason': decision === 'reject' ? reason : FieldValue.delete(),
      });
      // Goes public here when they already agreed to be listed.
      writeListing(transaction, uid, { ...profile, professional: { ...professional, verificationStatus } });
      transaction.create(auditLog().doc(), {
        type: 'verification',
        uid,
        decision,
        reason,
        specialty: professional.specialty,
        subSpecialty: professional.subSpecialty ?? null,
        documents: (professional.documents as SubmittedDocument[]).map(({ name }) => name),
        adminUid: admin.uid,
        at: FieldValue.serverTimestamp(),
      });
      return true;
    });
    if (!decided) {
      res.status(409).json({ error: 'not_submitted' });
      return;
    }

    // The decision stands even if this fails; the admin is told so the files can be removed by hand.
    let documentsDeleted = true;
    try {
      await getStorage().bucket().deleteFiles({ prefix: folder(uid) });
    } catch (error) {
      documentsDeleted = false;
      logger.error('Verification documents not deleted', { uid, error });
    }
    res.json({ ok: true, documentsDeleted });
  });

  return router;
}
