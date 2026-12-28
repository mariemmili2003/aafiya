import { type FormEvent, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';

import { ApiError, apiFetch } from '../lib/api';
import { type Language, type ReportReason, reportReasons } from '../lib/catalog';
import { useDialogFocus } from '../lib/use-dialog-focus';
import './auth-dialog.css';

const copy = {
  ar: {
    title: 'بلّغ على البروفايل هذا', text: 'التبليغ يشوفو فريق Afiya كان. المهني ما يعرفش شكون بعثو.', reason: 'شنوّة المشكل؟', choose: 'اختار…',
    details: 'التفاصيل', optional: '(اختياري)', hint: 'ما تكتبش معلومات على صحّتك ولا على صحّة حدّ آخر.', send: 'ابعث', cancel: 'بطّل', close: 'سكّر',
    errors: {
      reason: 'اختار المشكل.', already_reported: 'بلّغت على البروفايل هذا من قبل، ومازلنا نشوفو فيه.', too_many_reports: 'بعثت برشا تبليغات اليوم. عاود غدوة.', too_many_requests: 'برشا محاولات. عاود غدوة.',
      not_found: 'البروفايل هذا ما عادش منشور.', generic: 'التبليغ ما تبعثش. عاود جرّب.',
    } as Record<string, string>,
  },
  fr: {
    title: 'Signaler ce profil', text: 'Seule l’équipe d’Afiya voit votre signalement. Le professionnel ne saura pas qui l’a envoyé.', reason: 'Quel est le problème ?', choose: 'Choisir…',
    details: 'Détails', optional: '(facultatif)', hint: 'N’écrivez rien sur votre santé ni sur celle d’une autre personne.', send: 'Envoyer', cancel: 'Annuler', close: 'Fermer',
    errors: {
      reason: 'Choisissez le problème.', already_reported: 'Vous avez déjà signalé ce profil. Nous sommes en train de l’examiner.', too_many_reports: 'Vous avez envoyé trop de signalements aujourd’hui. Réessayez demain.', too_many_requests: 'Trop de tentatives. Réessayez demain.',
      not_found: 'Ce profil n’est plus publié.', generic: 'Le signalement n’a pas été envoyé. Réessayez.',
    } as Record<string, string>,
  },
};

type Props = { language: Language; providerId: string; onClose: () => void; onSent: () => void };

export function ReportDialog({ language, providerId, onClose, onSent }: Props) {
  const t = copy[language];
  const uid = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => { if (!busy) onClose(); };
  useDialogFocus(dialogRef, close);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason) { setError('reason'); return; }
    setError(null);
    setBusy(true);
    try {
      await apiFetch('/reports', { method: 'POST', body: JSON.stringify({ providerId, reason, details }) });
      onSent();
    } catch (err) {
      setBusy(false);
      const code = err instanceof ApiError ? String(err.body.error) : '';
      setError(t.errors[code] ? code : 'generic');
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
      <section ref={dialogRef} className="modal auth-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`} aria-describedby={`${uid}-text`} data-testid="dialog-report">
        <button className="modal-close" type="button" aria-label={t.close} onClick={close} disabled={busy}><X aria-hidden="true" /></button>
        <h2 id={`${uid}-title`} className="auth-title">{t.title}</h2>
        <form className="auth-form" onSubmit={submit} noValidate>
          <p id={`${uid}-text`} className="auth-intro">{t.text}</p>
          <label className="auth-field" htmlFor={`${uid}-reason`}><span>{t.reason}</span>
            <select id={`${uid}-reason`} value={reason} onChange={e => { setReason(e.target.value as ReportReason | ''); setError(null); }} data-testid="select-report-reason">
              <option value="">{t.choose}</option>
              {Object.entries(reportReasons[language]).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label className="auth-field" htmlFor={`${uid}-details`}><span>{t.details}<small> {t.optional}</small></span>
            <textarea id={`${uid}-details`} value={details} onChange={e => setDetails(e.target.value)} rows={4} maxLength={500} data-testid="input-report-details" />
            <small>{t.hint}</small>
          </label>
          {error && <p className="auth-error" role="alert">{t.errors[error]}</p>}
          <div className="account-actions">
            <button type="submit" className="btn btn-primary" disabled={busy} data-testid="button-send-report">{t.send}</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={close}>{t.cancel}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
