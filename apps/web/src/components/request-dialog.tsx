import { type FormEvent, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';

import { ApiError, apiFetch } from '../lib/api';
import type { Language } from '../lib/catalog';
import { useDialogFocus } from '../lib/use-dialog-focus';
import './auth-dialog.css';

const copy = {
  ar: {
    title: 'ابعث طلب', to: 'لـ', text: 'المهني باش يشوف اسمك، ولايتك، نومروك والرسالة متاعك. كان يقبل، يتّصل بيك هو.',
    urgent: 'Afiya موش خدمة استعجالية. في حالة استعجالية كلّم الإسعاف (SAMU) على 190.',
    phone: 'نومرو التليفون متاعك', message: 'رسالة', optional: '(اختياري)',
    hint: 'مثلا: وقتاش تحبّو يكلّمك، ولا وين تسكن. ما تكتبش تفاصيل على الصحّة: احكيها معاه بالتليفون.',
    send: 'ابعث الطلب', busy: 'قاعدين نبعثو…', cancel: 'بطّل', close: 'سكّر',
    errors: {
      phone: 'النومرو لازم يكون تونسي، فيه 8 أرقام.', email_not_verified: 'لازمك تثبّت الإيميل متاعك قبل. حلّ «فضائي» وتبّع الخطوات.',
      patient_only: 'الطلبات للمرضى والعايلات كان. حسابك حساب مهني، ولا مازال موش كامل.', already_requested: 'بعثت طلب للمهني هذا من قبل، ومازال ما جاوبش.',
      too_many_requests: 'بعثت برشا طلبات. عاود غدوة.', not_found: 'المهني هذا ما عادش منشور.', generic: 'الطلب ما تبعثش. عاود جرّب.',
    } as Record<string, string>,
  },
  fr: {
    title: 'Envoyer une demande', to: 'À', text: 'Le professionnel verra votre nom, votre gouvernorat, votre numéro et votre message. S’il accepte, c’est lui qui vous appelle.',
    urgent: 'Afiya n’est pas un service d’urgence. En cas d’urgence, appelez le SAMU au 190.',
    phone: 'Votre numéro de téléphone', message: 'Message', optional: '(facultatif)',
    hint: 'Par exemple : quand vous appeler, ou où vous habitez. N’écrivez pas de détails de santé : vous en parlerez au téléphone.',
    send: 'Envoyer la demande', busy: 'Envoi…', cancel: 'Annuler', close: 'Fermer',
    errors: {
      phone: 'Le numéro doit être un numéro tunisien à 8 chiffres.', email_not_verified: 'Confirmez d’abord votre adresse e-mail : ouvrez « Mon espace » et suivez les étapes.',
      patient_only: 'Les demandes sont réservées aux patients et aux familles. Votre compte est professionnel, ou n’est pas finalisé.', already_requested: 'Vous avez déjà envoyé une demande à ce professionnel. Il n’a pas encore répondu.',
      too_many_requests: 'Vous avez envoyé trop de demandes. Réessayez demain.', not_found: 'Ce professionnel n’est plus publié.', generic: 'La demande n’a pas été envoyée. Réessayez.',
    } as Record<string, string>,
  },
};

type Props = { language: Language; providerId: string; providerName: string; onClose: () => void; onSent: () => void };

export function RequestDialog({ language, providerId, providerName, onClose, onSent }: Props) {
  const t = copy[language];
  const uid = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => { if (!busy) onClose(); };
  useDialogFocus(dialogRef, close);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!phone.trim()) { setError('phone'); return; }
    setError(null);
    setBusy(true);
    try {
      await apiFetch('/requests', { method: 'POST', body: JSON.stringify({ providerId, phone, message }) });
      onSent();
    } catch (err) {
      setBusy(false);
      const code = err instanceof ApiError ? String(err.body.error) : '';
      setError(t.errors[code] ? code : 'generic');
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
      <section ref={dialogRef} className="modal auth-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`} aria-describedby={`${uid}-text`} data-testid="dialog-request">
        <button className="modal-close" type="button" aria-label={t.close} onClick={close} disabled={busy}><X aria-hidden="true" /></button>
        <h2 id={`${uid}-title`} className="auth-title">{t.title}</h2>
        <form className="auth-form" onSubmit={submit} noValidate>
          <p className="auth-intro"><strong>{t.to} <bdi>{providerName}</bdi></strong></p>
          <p id={`${uid}-text`} className="auth-intro">{t.text}</p>
          <label className="auth-field" htmlFor={`${uid}-phone`}><span>{t.phone}</span>
            <input id={`${uid}-phone`} type="tel" dir="ltr" autoComplete="tel" value={phone} onChange={e => { setPhone(e.target.value); setError(null); }} maxLength={20} data-testid="input-request-phone" />
          </label>
          <label className="auth-field" htmlFor={`${uid}-message`}><span>{t.message}<small> {t.optional}</small></span>
            <textarea id={`${uid}-message`} value={message} onChange={e => setMessage(e.target.value)} rows={4} maxLength={500} data-testid="input-request-message" />
            <small>{t.hint}</small>
          </label>
          <p className="auth-note">{t.urgent}</p>
          {error && <p className="auth-error" role="alert">{t.errors[error]}</p>}
          <div className="account-actions">
            <button type="submit" className="btn btn-primary" disabled={busy} data-testid="button-send-request">{busy ? t.busy : t.send}</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={close}>{t.cancel}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
