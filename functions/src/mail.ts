import { type DocumentReference, FieldValue, Timestamp, type Transaction, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import nodemailer, { type Transporter } from 'nodemailer';

/**
 * Emails (issue #25). The API adds a document to `mail`; `sendMail` sends it over SMTP and writes
 * the result in `delivery`. Off while EMAIL_FROM is empty: nothing is queued and `sendMail` is not
 * deployed, so a deploy does not need the SMTP_URI secret. How to turn it on: README, "Emails".
 */
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
/** Waits before the second and third attempts. */
const RETRY_DELAYS_MS = [2_000, 10_000];

const mail = () => getFirestore().collection('mail');
export const emailFrom = () => process.env.EMAIL_FROM?.trim() || null;
const spaceUrl = () => `https://${process.env.GCLOUD_PROJECT ?? 'afiya-bcf77'}.web.app/espace`;

/**
 * Never add names, specialties, messages or the answer itself: that someone contacts a
 * professional already says something about their health, and emails are not private.
 * Both languages, because we do not store which one the person uses.
 */
const templates = {
  new_request: {
    subject: 'طلب جديد على Afiya — Nouvelle demande sur Afiya',
    ar: 'وصلك طلب جديد على Afiya. ادخل لـ«فضائي» باش تقراه وتجاوب عليه.',
    fr: 'Vous avez reçu une nouvelle demande sur Afiya. Ouvrez « Mon espace » pour la lire et y répondre.',
  },
  request_answered: {
    subject: 'جاك جواب على Afiya — Vous avez une réponse sur Afiya',
    ar: 'طلبك على Afiya جاك عليه جواب. ادخل لـ«فضائي» باش تشوفو.',
    fr: 'Votre demande sur Afiya a reçu une réponse. Ouvrez « Mon espace » pour la voir.',
  },
} as const;
export type MailKind = keyof typeof templates;

function messageOf(kind: MailKind) {
  const { subject, ar, fr } = templates[kind];
  const url = spaceUrl();
  const automatic = { ar: 'الإيميل هذا يتبعث وحدو. ما تجاوبش عليه.', fr: 'Cet e-mail est automatique, merci de ne pas y répondre.' };
  const block = (language: 'ar' | 'fr', body: string, link: string) =>
    `<div lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}" style="font:16px/1.7 sans-serif;color:#173e37;margin-bottom:28px">`
    + `<p>${body}</p><p><a href="${url}" style="color:#1e594e;font-weight:bold">${link}</a></p>`
    + `<p style="font-size:13px;color:#60796e">${automatic[language]}</p></div>`;
  return {
    subject,
    text: `${ar}\n${url}\n${automatic.ar}\n\n${fr}\n${url}\n${automatic.fr}\n`,
    html: block('ar', ar, 'حلّ فضائي') + block('fr', fr, 'Ouvrir Mon espace'),
  };
}

/** Queues an email in the same transaction as the change it announces. `to` must be a confirmed address. */
export function queueMail(transaction: Transaction, uid: string, to: string | null, kind: MailKind) {
  if (!to || !emailFrom()) return;
  transaction.create(mail().doc(), {
    uid, // so that it is deleted with the account
    to,
    message: messageOf(kind),
    createdAt: FieldValue.serverTimestamp(),
    expireAt: Timestamp.fromMillis(Date.now() + RETENTION_MS), // TTL policy in firestore.indexes.json
  });
}

export async function deleteMail(uid: string) {
  const { docs } = await mail().where('uid', '==', uid).get();
  await Promise.all(docs.map(doc => doc.ref.delete()));
}

/** Sends one queued email and records the result. Exported for the tests. */
export async function deliver(ref: DocumentReference, transport: Pick<Transporter, 'sendMail'>, from: string, delays = RETRY_DELAYS_MS) {
  // Firestore can fire the same event twice: only the first one gets to send.
  const queued = await getFirestore().runTransaction(async transaction => {
    const data = (await transaction.get(ref)).data();
    if (!data || data.delivery) return null;
    transaction.update(ref, { delivery: { state: 'PROCESSING', attempts: 0, error: null, startTime: FieldValue.serverTimestamp() } });
    return data;
  });
  if (!queued) return;

  for (let attempt = 1; ; attempt++) {
    let failure: unknown = null;
    try {
      await transport.sendMail({ from, to: queued.to, ...queued.message });
    } catch (error) {
      failure = error;
    }
    // 5xx: the server refused for good, for example an address that does not exist.
    const permanent = Number((failure as { responseCode?: number } | null)?.responseCode) >= 500;
    const retry = !!failure && !permanent && attempt <= delays.length;
    if (!retry) {
      if (failure) logger.error('Email not sent', { id: ref.id, attempts: attempt, code: (failure as { code?: string }).code });
      const update = {
        'delivery.state': failure ? 'ERROR' : 'SUCCESS',
        'delivery.attempts': attempt,
        'delivery.error': failure ? String((failure as Error).message ?? failure).slice(0, 500) : null,
        'delivery.endTime': FieldValue.serverTimestamp(),
      };
      // The account, and this document with it, may be gone by now.
      await ref.update(update).catch(error => logger.warn('Email result not saved', { id: ref.id, code: error.code }));
      return;
    }
    await new Promise(resolve => setTimeout(resolve, delays[attempt - 1]));
  }
}

/** Only call when emails are on: declaring the secret makes every deploy require it. */
export function createSendMail(from: string) {
  const smtpUri = defineSecret('SMTP_URI');
  return onDocumentCreated({ document: 'mail/{id}', secrets: [smtpUri], timeoutSeconds: 120 }, async event => {
    if (!event.data) return;
    await deliver(event.data.ref, nodemailer.createTransport(smtpUri.value(), { from }), from);
  });
}
