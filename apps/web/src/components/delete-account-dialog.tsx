import { type FormEvent, useId, useRef, useState } from 'react';
import { FirebaseError } from 'firebase/app';
import { EmailAuthProvider, GoogleAuthProvider, type User, reauthenticateWithCredential, reauthenticateWithPopup } from 'firebase/auth';
import { X } from 'lucide-react';

import { apiFetch } from '../lib/api';
import type { Language } from '../lib/catalog';
import { useDialogFocus } from '../lib/use-dialog-focus';
import { PENDING_PROFILE_KEY } from './auth-dialog';

const copy = {
  ar: {
    title: 'تحبّ تفسخ حسابك؟',
    text: 'باش نفسخو حسابك، معلوماتك والملفات متاعك الكل. ما تنجّمش ترجّعهم من بعد.',
    password: 'اكتب كلمة السر باش تأكّد', google: 'باش نطلبو منك تدخل بـ Google مرّة أخرى باش نتأكّدو إلّي إنتي صاحب الحساب.',
    confirm: 'افسخ حسابي نهائيا', busy: 'قاعدين نفسخو…', cancel: 'لا، خلّي حسابي', close: 'سكّر',
    errors: {
      required: 'اكتب كلمة السر.', 'auth/invalid-credential': 'كلمة السر غالطة.', 'auth/user-mismatch': 'اخترت حساب Google آخر. اختار الحساب اللي دخلت بيه.',
      'auth/popup-blocked': 'المتصفّح سكّر نافذة Google. اسمح بالنوافذ وعاود.', 'auth/too-many-requests': 'برشا محاولات. عاود بعد شوية.',
      'auth/network-request-failed': 'مشكل في الكونكسيون. ثبّت وعاود.', generic: 'ما نجّمناش نكمّلو فسخ الحساب. عاود جرّب.',
    } as Record<string, string>,
  },
  fr: {
    title: 'Supprimer votre compte ?',
    text: 'Votre compte, vos informations et vos fichiers seront tous supprimés. Vous ne pourrez pas les récupérer.',
    password: 'Saisissez votre mot de passe pour confirmer', google: 'Google vous demandera de vous reconnecter, pour confirmer que ce compte est bien le vôtre.',
    confirm: 'Supprimer définitivement', busy: 'Suppression…', cancel: 'Garder mon compte', close: 'Fermer',
    errors: {
      required: 'Saisissez votre mot de passe.', 'auth/invalid-credential': 'Mot de passe incorrect.', 'auth/user-mismatch': 'Vous avez choisi un autre compte Google. Choisissez celui de ce compte Afiya.',
      'auth/popup-blocked': 'La fenêtre Google a été bloquée. Autorisez les fenêtres pop-up puis réessayez.', 'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes.',
      'auth/network-request-failed': 'Problème de connexion. Vérifiez votre réseau.', generic: 'La suppression n’a pas pu être terminée. Réessayez.',
    } as Record<string, string>,
  },
};

type Props = { language: Language; user: User; onClose: () => void; onDeleted: () => void };

export function DeleteAccountDialog({ language, user, onClose, onDeleted }: Props) {
  const t = copy[language];
  const uid = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Someone who linked both can confirm with the password, without a pop-up.
  const hasPassword = user.providerData.some(provider => provider.providerId === 'password');
  const close = () => { if (!busy) onClose(); };
  useDialogFocus(dialogRef, close);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (hasPassword && !password) { setError(t.errors.required); return; }
    setBusy(true);
    try {
      // The API only deletes accounts that signed in within the last few minutes.
      if (hasPassword) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password));
      else await reauthenticateWithPopup(user, new GoogleAuthProvider());
      await user.getIdToken(true);
      await apiFetch('/me', { method: 'DELETE' });
    } catch (err) {
      setBusy(false);
      const code = err instanceof FirebaseError ? err.code : '';
      // Closing the Google window is not an error.
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      setError(t.errors[code === 'auth/wrong-password' ? 'auth/invalid-credential' : code] ?? t.errors.generic);
      return;
    }
    // Otherwise the next account created on this device would inherit it.
    try { localStorage.removeItem(PENDING_PROFILE_KEY); } catch { /* ignore */ }
    onDeleted();
  }

  return (
    <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
      <section ref={dialogRef} className="modal auth-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`} aria-describedby={`${uid}-text`} data-testid="dialog-delete-account">
        <button className="modal-close" type="button" aria-label={t.close} onClick={close} disabled={busy}><X aria-hidden="true" /></button>
        <h2 id={`${uid}-title`} className="auth-title">{t.title}</h2>
        <form className="auth-form" onSubmit={submit} noValidate>
          <p id={`${uid}-text`} className="auth-intro">{t.text}</p>
          {hasPassword ? (
            <label className="auth-field" htmlFor={`${uid}-password`}><span>{t.password}</span>
              <input id={`${uid}-password`} type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" dir="ltr" data-testid="input-delete-password" />
            </label>
          ) : <p className="auth-note">{t.google}</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <div className="account-actions">
            <button type="submit" className="btn account-delete-confirm" disabled={busy} data-testid="button-confirm-delete">{busy ? t.busy : t.confirm}</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={close} data-testid="button-cancel-delete">{t.cancel}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
