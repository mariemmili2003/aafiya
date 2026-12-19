import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { FirebaseError } from 'firebase/app';
import { sendPasswordResetEmail, updateProfile } from 'firebase/auth';
import { BriefcaseMedical, Eye, EyeOff, UserRound, X } from 'lucide-react';

import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { type AccountType, type Language, REEDUCATION, governorates, reeducationTypes, services } from '../lib/catalog';
import { auth } from '../lib/firebase';
import './auth-dialog.css';

// 'complete' finishes the profile of someone who signed in with Google for the first time.
export type AuthMode = 'login' | 'register' | 'reset' | 'complete';

const copy = {
  ar: {
    login: 'الدخول', register: 'حساب جديد', resetTitle: 'نسيت كلمة السر',
    loginTitle: 'مرحبا بيك من جديد', registerTitle: 'اعمل حسابك المجاني',
    iam: 'إنتي:', patient: 'مريض ولا عايلة', patientHint: 'تلوّج على رعاية ليك ولا لقريبك',
    professional: 'مهني صحّة', professionalHint: 'تقدّم خدمات صحية ولا مرافقة',
    name: 'الاسم واللقب', email: 'الإيميل', password: 'كلمة السر', passwordHint: '8 حروف على الأقل.',
    show: 'ورّي كلمة السر', hide: 'خبّي كلمة السر',
    optional: '(اختياري)', specialty: 'الاختصاص', choose: 'اختار…', reeducation: 'نوع إعادة التأهيل', governorate: 'الولاية',
    consentBefore: 'قريت ونوافق على ', consentLink: 'سياسة الخصوصية', consentAfter: '.',
    proNote: 'بروفايلك ما يتنشرش قبل ما نتثبّتو من وثائقك.',
    submitLogin: 'دخول', submitRegister: 'اعمل الحساب', submitReset: 'ابعثلي رابط',
    forgot: 'نسيت كلمة السر؟', noAccount: 'ما عندكش حساب؟', hasAccount: 'عندك حساب؟', back: 'رجوع للدخول',
    resetIntro: 'اكتب الإيميل متاعك ونبعثولك رابط باش تبدّل كلمة السر.',
    resetSent: 'كان الإيميل هذا مسجّل عندنا، باش يوصلك رابط بعد شوية.',
    close: 'سكّر',
    google: 'كمّل بـ Google', or: 'ولا',
    completeTitle: 'كمّل حسابك', completeIntro: 'خطوة وحدة: قلّنا شكون إنتي باش نحضّرولك الفضاء المناسب.', submitComplete: 'كمّل',
    errors: {
      required: 'عمّر الخانات الكل.', consent: 'لازم توافق على سياسة الخصوصية.',
      'auth/popup-blocked': 'المتصفّح سكّر نافذة Google. اسمح بالنوافذ وعاود.',
      'auth/account-exists-with-different-credential': 'الإيميل هذا عندو حساب بكلمة سر. ادخل بالإيميل وكلمة السر.',
      'auth/unauthorized-domain': 'الدخول بـ Google موش متوفّر في العنوان هذا.',
      'auth/operation-not-allowed': 'الدخول بـ Google موش مفعّل توّا.',
      'auth/email-already-in-use': 'الإيميل هذا عندو حساب. جرّب تدخل.',
      'auth/invalid-email': 'الإيميل موش صحيح.',
      'auth/weak-password': 'كلمة السر ضعيفة: 8 حروف على الأقل.',
      'auth/invalid-credential': 'الإيميل ولا كلمة السر غالطين.',
      'auth/too-many-requests': 'برشا محاولات. عاود بعد شوية.',
      'auth/network-request-failed': 'مشكل في الكونكسيون. ثبّت وعاود.',
      generic: 'صار مشكل. عاود جرّب.',
    } as Record<string, string>,
  },
  fr: {
    login: 'Connexion', register: 'Inscription', resetTitle: 'Mot de passe oublié',
    loginTitle: 'Bon retour sur Afiya', registerTitle: 'Créez votre compte gratuit',
    iam: 'Vous êtes :', patient: 'Patient ou famille', patientHint: 'Vous cherchez des soins pour vous ou un proche',
    professional: 'Professionnel de santé', professionalHint: 'Vous proposez des soins ou un accompagnement',
    name: 'Nom et prénom', email: 'E-mail', password: 'Mot de passe', passwordHint: '8 caractères minimum.',
    show: 'Afficher le mot de passe', hide: 'Masquer le mot de passe',
    optional: '(facultatif)', specialty: 'Spécialité', choose: 'Choisir…', reeducation: 'Type de rééducation', governorate: 'Gouvernorat',
    consentBefore: 'J’ai lu et j’accepte la ', consentLink: 'politique de confidentialité', consentAfter: '.',
    proNote: 'Votre profil ne sera publié qu’après vérification de vos documents.',
    submitLogin: 'Se connecter', submitRegister: 'Créer mon compte', submitReset: 'Envoyer le lien',
    forgot: 'Mot de passe oublié ?', noAccount: 'Pas encore de compte ?', hasAccount: 'Déjà un compte ?', back: 'Retour à la connexion',
    resetIntro: 'Saisissez votre e-mail : nous vous enverrons un lien pour choisir un nouveau mot de passe.',
    resetSent: 'Si cet e-mail correspond à un compte, un lien vient de vous être envoyé.',
    close: 'Fermer',
    google: 'Continuer avec Google', or: 'ou',
    completeTitle: 'Finalisez votre compte', completeIntro: 'Une dernière étape : dites-nous qui vous êtes pour préparer le bon espace.', submitComplete: 'Continuer',
    errors: {
      required: 'Merci de remplir tous les champs.', consent: 'Merci d’accepter la politique de confidentialité.',
      'auth/popup-blocked': 'La fenêtre Google a été bloquée. Autorisez les fenêtres pop-up puis réessayez.',
      'auth/account-exists-with-different-credential': 'Un compte existe déjà avec cet e-mail et un mot de passe. Connectez-vous avec votre e-mail.',
      'auth/unauthorized-domain': 'La connexion Google n’est pas disponible sur cette adresse.',
      'auth/operation-not-allowed': 'La connexion Google n’est pas encore activée.',
      'auth/email-already-in-use': 'Un compte existe déjà avec cet e-mail. Connectez-vous.',
      'auth/invalid-email': 'Adresse e-mail invalide.',
      'auth/weak-password': 'Mot de passe trop faible : 8 caractères minimum.',
      'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
      'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes.',
      'auth/network-request-failed': 'Problème de connexion. Vérifiez votre réseau.',
      generic: 'Une erreur est survenue. Réessayez.',
    } as Record<string, string>,
  },
};

/** Saved until the server has the profile, so a failed call can be retried from the account page. */
export const PENDING_PROFILE_KEY = 'afiya-pending-profile';

export type ProfileInput = {
  accountType: AccountType;
  displayName: string;
  governorate: string | null;
  specialty?: number;
  subSpecialty?: string | null;
};

export async function saveProfile(profile: ProfileInput) {
  await apiFetch('/profile', { method: 'POST', body: JSON.stringify(profile) });
  try { localStorage.removeItem(PENDING_PROFILE_KEY); } catch { /* ignore */ }
}

type Props = {
  language: Language;
  mode: AuthMode;
  initialType: AccountType;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onSuccess: () => void;
  onOpenPrivacy: () => void;
};

export function AuthDialog({ language, mode, initialType, onModeChange, onClose, onSuccess, onOpenPrivacy }: Props) {
  const t = copy[language];
  const uid = useId();
  const { user, signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth();
  const dialogRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [accountType, setAccountType] = useState<AccountType>(initialType);
  const [name, setName] = useState(mode === 'complete' ? user?.displayName ?? '' : '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [specialty, setSpecialty] = useState('');
  const [subSpecialty, setSubSpecialty] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => { setError(''); setResetSent(false); }, [mode]);

  // Focus the first field, close on Escape, keep Tab inside the dialog.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('input:not([type=radio]):not([type=checkbox]), select')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button, a[href], input, select');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, []);

  useEffect(() => {
    dialogRef.current?.querySelector<HTMLElement>('input:not([type=radio]):not([type=checkbox]), select')?.focus();
  }, [mode]);

  // Firebase reports a bad email/password pair under several codes depending on settings.
  const sameAsInvalid = ['auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials'];
  const messageFor = (err: unknown) => {
    if (!(err instanceof FirebaseError)) return t.errors.generic;
    const code = sameAsInvalid.includes(err.code) ? 'auth/invalid-credential' : err.code;
    return t.errors[code] ?? t.errors.generic;
  };

  // Closing the Google window is not an error.
  const silentCodes = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

  async function continueWithGoogle() {
    setError('');
    setBusy(true);
    try {
      const googleUser = await signInWithGoogle();
      const me = await apiFetch<{ profile?: { accountType?: AccountType } }>('/me').catch(() => null);
      if (me?.profile?.accountType) { onSuccess(); return; }
      // First Google sign-in: still ask patient/professional and consent.
      if (!name.trim()) setName(googleUser.displayName ?? '');
      onModeChange('complete');
    } catch (err) {
      if (!(err instanceof FirebaseError && silentCodes.includes(err.code))) setError(messageFor(err));
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const isPro = accountType === 'professional';

    if (mode === 'reset') {
      if (!email.trim()) { setError(t.errors.required); return; }
      setBusy(true);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        setResetSent(true);
      } catch (err) {
        // Don't reveal whether the address has an account.
        if (err instanceof FirebaseError && err.code === 'auth/user-not-found') setResetSent(true);
        else setError(messageFor(err));
      } finally { setBusy(false); }
      return;
    }

    if (mode === 'login') {
      if (!email.trim() || !password) { setError(t.errors.required); return; }
      setBusy(true);
      try {
        await signInWithEmail(email.trim(), password);
        onSuccess();
      } catch (err) { setError(messageFor(err)); }
      finally { setBusy(false); }
      return;
    }

    const needsCredentials = mode === 'register';
    if (!name.trim() || (needsCredentials && (!email.trim() || !password)) || (isPro && (!specialty || !governorate))
      || (isPro && Number(specialty) === REEDUCATION && !subSpecialty)) {
      setError(t.errors.required);
      return;
    }
    if (!consent) { setError(t.errors.consent); return; }
    setBusy(true);
    try {
      const account = needsCredentials ? await signUpWithEmail(email.trim(), password) : user;
      if (!account) { setError(t.errors.generic); return; }
      if (account.displayName !== name.trim()) await updateProfile(account, { displayName: name.trim() });
      const profile: ProfileInput = {
        accountType,
        displayName: name.trim(),
        governorate: governorate || null,
        ...(isPro ? { specialty: Number(specialty), subSpecialty: Number(specialty) === REEDUCATION ? subSpecialty : null } : {}),
      };
      try { localStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(profile)); } catch { /* ignore */ }
      // The account exists even if this call fails; the account page retries it.
      await saveProfile(profile).catch(() => undefined);
      onSuccess();
    } catch (err) { setError(messageFor(err)); }
    finally { setBusy(false); }
  }

  const title = { login: t.loginTitle, register: t.registerTitle, reset: t.resetTitle, complete: t.completeTitle }[mode];
  const isPro = accountType === 'professional';
  // Fields shared by email sign-up and the Google "complete your profile" step.
  const profileStep = mode === 'register' || mode === 'complete';

  return (
    <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} className="modal auth-dialog" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`} data-testid="dialog-auth">
        <button className="modal-close" type="button" aria-label={t.close} onClick={onClose} data-testid="button-close-auth"><X aria-hidden="true" /></button>

        {(mode === 'login' || mode === 'register') && (
          <div className="auth-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => onModeChange('login')} data-testid="tab-login">{t.login}</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => onModeChange('register')} data-testid="tab-register">{t.register}</button>
          </div>
        )}

        <h2 id={`${uid}-title`} className="auth-title">{title}</h2>

        {(mode === 'login' || mode === 'register') && (
          <>
            <button type="button" className="btn auth-google" onClick={continueWithGoogle} disabled={busy} data-testid="button-google">
              <GoogleLogo />{t.google}
            </button>
            <p className="auth-or"><span>{t.or}</span></p>
          </>
        )}

        <form className="auth-form" onSubmit={submit} noValidate>
          {mode === 'complete' && <p className="auth-intro">{t.completeIntro}</p>}

          {profileStep && (
            <fieldset className="auth-types">
              <legend>{t.iam}</legend>
              {(['patient', 'professional'] as const).map(type => {
                const Icon = type === 'patient' ? UserRound : BriefcaseMedical;
                return (
                  <label key={type} className={`auth-type${accountType === type ? ' on' : ''}`}>
                    <input type="radio" name={`${uid}-type`} value={type} checked={accountType === type} onChange={() => setAccountType(type)} data-testid={`radio-${type}`} />
                    <Icon aria-hidden="true" />
                    <span><strong>{t[type]}</strong><small>{type === 'patient' ? t.patientHint : t.professionalHint}</small></span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {mode === 'reset' && <p className="auth-intro">{t.resetIntro}</p>}

          {profileStep && (
            <label className="auth-field" htmlFor={`${uid}-name`}><span>{t.name}</span>
              <input id={`${uid}-name`} value={name} onChange={e => setName(e.target.value)} autoComplete="name" maxLength={80} data-testid="input-name" />
            </label>
          )}

          {mode !== 'complete' && (
            <label className="auth-field" htmlFor={`${uid}-email`}><span>{t.email}</span>
              <input id={`${uid}-email`} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" dir="ltr" data-testid="input-email" />
            </label>
          )}

          {(mode === 'login' || mode === 'register') && (
            <label className="auth-field" htmlFor={`${uid}-password`}><span>{t.password}</span>
              <span className="auth-password">
                <input id={`${uid}-password`} type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} dir="ltr" data-testid="input-password" />
                <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? t.hide : t.show} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </span>
              {mode === 'register' && <small>{t.passwordHint}</small>}
            </label>
          )}

          {profileStep && isPro && (
            <>
              <label className="auth-field" htmlFor={`${uid}-specialty`}><span>{t.specialty}</span>
                <select id={`${uid}-specialty`} value={specialty} onChange={e => { setSpecialty(e.target.value); setSubSpecialty(''); }} data-testid="select-specialty">
                  <option value="">{t.choose}</option>
                  {services[language].map((name, index) => <option key={name} value={index}>{name}</option>)}
                </select>
              </label>
              {Number(specialty) === REEDUCATION && specialty !== '' && (
                <label className="auth-field" htmlFor={`${uid}-reeducation`}><span>{t.reeducation}</span>
                  <select id={`${uid}-reeducation`} value={subSpecialty} onChange={e => setSubSpecialty(e.target.value)} data-testid="select-reeducation-pro">
                    <option value="">{t.choose}</option>
                    {reeducationTypes.map(type => <option key={type.id} value={type.id}>{type[language]}</option>)}
                  </select>
                </label>
              )}
            </>
          )}

          {profileStep && (
            <label className="auth-field" htmlFor={`${uid}-gov`}><span>{t.governorate}{!isPro && <small> {t.optional}</small>}</span>
              <select id={`${uid}-gov`} value={governorate} onChange={e => setGovernorate(e.target.value)} data-testid="select-governorate-pro">
                <option value="">{t.choose}</option>
                {governorates.map(g => <option key={g.id} value={g.id}>{g[language]}</option>)}
              </select>
            </label>
          )}

          {profileStep && isPro && <p className="auth-note">{t.proNote}</p>}

          {profileStep && (
            <label className="auth-consent">
              <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} data-testid="checkbox-consent" />
              <span>{t.consentBefore}<button type="button" className="auth-link" onClick={onOpenPrivacy}>{t.consentLink}</button>{t.consentAfter}</span>
            </label>
          )}

          {error && <p className="auth-error" role="alert">{error}</p>}
          {resetSent && <p className="auth-success" role="status">{t.resetSent}</p>}

          <button type="submit" className="btn btn-primary auth-submit" disabled={busy} data-testid="button-auth-submit">
            {{ login: t.submitLogin, register: t.submitRegister, reset: t.submitReset, complete: t.submitComplete }[mode]}
          </button>
        </form>

        <div className="auth-footer">
          {mode === 'login' && <>
            <button type="button" className="auth-link" onClick={() => onModeChange('reset')}>{t.forgot}</button>
            <span>{t.noAccount} <button type="button" className="auth-link" onClick={() => onModeChange('register')}>{t.register}</button></span>
          </>}
          {mode === 'register' && <span>{t.hasAccount} <button type="button" className="auth-link" onClick={() => onModeChange('login')}>{t.login}</button></span>}
          {mode === 'reset' && <button type="button" className="auth-link" onClick={() => onModeChange('login')}>{t.back}</button>}
        </div>
      </section>
    </div>
  );
}

/** Google's "G" mark, as required next to "Continue with Google". */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
