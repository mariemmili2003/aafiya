import { useCallback, useEffect, useState } from 'react';
import { Check, Clock, Phone, RefreshCw, X } from 'lucide-react';

import { ApiError, apiFetch } from '../lib/api';
import type { Language } from '../lib/catalog';
import { governorateLabel, specialtyLabel } from '../lib/providers';
import './account-page.css';

/** What `GET /api/requests` returns: the professional's side has the patient, and the other way round. */
type ContactRequest = {
  id: string; status: 'pending' | 'accepted' | 'declined'; phone: string | null; message: string | null; createdAt: string;
  patientName?: string; patientGovernorate?: string | null;
  providerId?: string; providerName?: string; specialty?: number; subSpecialty?: string | null;
};

const copy = {
  ar: {
    sent: 'الطلبات متاعي', received: 'الطلبات اللي وصلوك', refresh: 'حدّث', loading: 'لحظة…',
    loadError: 'ما نجّمناش نجيبو الطلبات. عاود جرّب.',
    noneSent: 'مازلت ما بعثت حتى طلب. لوّج على مهني، حلّ البروفايل متاعو وابعثلو طلب.',
    noneReceived: 'مازال ما وصلك حتى طلب. كي عايلة تبعثلك طلب، تلقاه هوني.',
    sentStatus: { pending: 'نستنّاو في الجواب', accepted: 'تقبل. المهني باش يكلّمك', declined: 'ما تقبلش' },
    receivedStatus: { pending: 'يستنّى في جوابك', accepted: 'قبلتو', declined: 'رفضتو' },
    declinedHint: 'تنجّم تلوّج على مهني آخر.',
    phone: 'النومرو', message: 'الرسالة', date: 'التاريخ', where: 'الولاية',
    accept: 'اقبل', decline: 'ارفض', call: 'كلّم', remove: 'افسخ الطلب',
    confirmDecline: 'ترفض الطلب هذا؟ النومرو والرسالة يتفسخو.', yesDecline: 'أي، ارفض',
    confirmRemove: 'تفسخ الطلب هذا؟ يتنحّى عند المهني زادة.', yesRemove: 'أي، افسخ', cancel: 'لا، بطّل',
    errors: { not_found: 'الطلب هذا ما عادش موجود.', already_answered: 'جاوبت على الطلب هذا من قبل.', generic: 'ما خدمتش. عاود جرّب.' } as Record<string, string>,
  },
  fr: {
    sent: 'Mes demandes', received: 'Demandes reçues', refresh: 'Actualiser', loading: 'Un instant…',
    loadError: 'Impossible de charger les demandes. Réessayez.',
    noneSent: 'Vous n’avez pas encore envoyé de demande. Cherchez un professionnel, ouvrez son profil et envoyez-lui une demande.',
    noneReceived: 'Aucune demande pour l’instant. Quand une famille vous en envoie une, elle apparaît ici.',
    sentStatus: { pending: 'En attente de réponse', accepted: 'Acceptée. Le professionnel va vous appeler', declined: 'Refusée' },
    receivedStatus: { pending: 'En attente de votre réponse', accepted: 'Vous avez accepté', declined: 'Vous avez refusé' },
    declinedHint: 'Vous pouvez chercher un autre professionnel.',
    phone: 'Téléphone', message: 'Message', date: 'Date', where: 'Gouvernorat',
    accept: 'Accepter', decline: 'Refuser', call: 'Appeler', remove: 'Supprimer la demande',
    confirmDecline: 'Refuser cette demande ? Le numéro et le message seront effacés.', yesDecline: 'Oui, refuser',
    confirmRemove: 'Supprimer cette demande ? Elle disparaîtra aussi chez le professionnel.', yesRemove: 'Oui, supprimer', cancel: 'Non, annuler',
    errors: { not_found: 'Cette demande n’existe plus.', already_answered: 'Vous avez déjà répondu à cette demande.', generic: 'L’action n’a pas abouti. Réessayez.' } as Record<string, string>,
  },
};

const statusStyle = { pending: ['pending', Clock], accepted: ['ok', Check], declined: ['refused', X] } as const;

/** Requests sent by a patient, or received by a professional (issue #24). */
export function RequestsCard({ language, received }: { language: Language; received: boolean }) {
  const t = copy[language];
  const [requests, setRequests] = useState<ContactRequest[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRequests((await apiFetch<{ requests: ContactRequest[] }>('/requests')).requests);
      setLoadFailed(false);
    } catch { setLoadFailed(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(run: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await run();
    } catch (err) {
      const code = err instanceof ApiError ? String(err.body.error) : '';
      setError(t.errors[code] ? code : 'generic');
    }
    setConfirming(null);
    await load();
    setBusy(false);
  }
  const answer = (id: string, status: 'accepted' | 'declined') =>
    act(() => apiFetch(`/requests/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }));
  const remove = (id: string) => act(() => apiFetch(`/requests/${id}`, { method: 'DELETE' }));

  const date = new Intl.DateTimeFormat(language === 'ar' ? 'ar-TN' : 'fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <section className="account-card account-profile" data-testid="requests">
      <div className="requests-head">
        <h2>{received ? t.received : t.sent}</h2>
        <button type="button" className="auth-link" onClick={() => act(async () => undefined)} disabled={busy} data-testid="button-refresh-requests"><RefreshCw aria-hidden="true" />{t.refresh}</button>
      </div>
      {error && <p className="account-error" role="alert">{t.errors[error]}</p>}
      {loadFailed && <p className="account-error" role="alert">{t.loadError}</p>}
      {!requests ? !loadFailed && <p>{t.loading}</p> : !requests.length ? <p data-testid="requests-empty">{received ? t.noneReceived : t.noneSent}</p> : (
        <ul className="requests-list">
          {requests.map(request => {
            const [style, Icon] = statusStyle[request.status];
            return (
              <li key={request.id} data-testid="request-item">
                <h3>{received ? <bdi>{request.patientName}</bdi> : <a href={`/pro/${request.providerId}`}><bdi>{request.providerName}</bdi></a>}</h3>
                {!received && <p className="provider-specialty">{specialtyLabel({ specialty: request.specialty!, subSpecialty: request.subSpecialty ?? null }, language)}</p>}
                <p className={`account-status ${style}`} data-testid="request-status"><Icon aria-hidden="true" />{(received ? t.receivedStatus : t.sentStatus)[request.status]}</p>
                {!received && request.status === 'declined' && <p>{t.declinedHint}</p>}
                <dl className="account-details">
                  {received && request.patientGovernorate && <><dt>{t.where}</dt><dd>{governorateLabel(request.patientGovernorate, language)}</dd></>}
                  {request.phone && <><dt>{t.phone}</dt><dd><bdi dir="ltr">{request.phone}</bdi></dd></>}
                  {request.message && <><dt>{t.message}</dt><dd className="pro-bio" dir="auto">{request.message}</dd></>}
                  <dt>{t.date}</dt><dd>{date.format(new Date(request.createdAt))}</dd>
                </dl>
                {confirming === request.id ? (
                  <div className="request-confirm" role="group">
                    <p>{received ? t.confirmDecline : t.confirmRemove}</p>
                    <div className="account-actions">
                      <button type="button" className="btn account-delete-confirm" disabled={busy} onClick={() => received ? answer(request.id, 'declined') : remove(request.id)} data-testid="button-confirm-request">{received ? t.yesDecline : t.yesRemove}</button>
                      <button type="button" className="btn btn-quiet" disabled={busy} autoFocus onClick={() => setConfirming(null)}>{t.cancel}</button>
                    </div>
                  </div>
                ) : (
                  <div className="account-actions">
                    {received && request.status === 'pending' && <>
                      <button type="button" className="btn btn-primary" disabled={busy} onClick={() => answer(request.id, 'accepted')} data-testid="button-accept-request">{t.accept}</button>
                      <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => setConfirming(request.id)} data-testid="button-decline-request">{t.decline}</button>
                    </>}
                    {received && request.status === 'accepted' && request.phone && <a className="btn btn-primary" href={`tel:${request.phone}`} data-testid="link-call-patient"><Phone aria-hidden="true" />{t.call}</a>}
                    {!received && <button type="button" className="btn account-delete" disabled={busy} onClick={() => setConfirming(request.id)} data-testid="button-remove-request">{t.remove}</button>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
