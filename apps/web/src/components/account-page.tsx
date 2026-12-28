import { useEffect, useState } from 'react';
import { BadgeCheck, CalendarCheck, Clock, HandHeart, LogOut, Pill, Search } from 'lucide-react';

import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { type AccountType, type Language, reeducationTypes, services } from '../lib/catalog';
import { AppointmentChecklist } from './appointment-checklist';
import { PENDING_PROFILE_KEY, type ProfileInput, saveProfile } from './auth-dialog';
import { CareTips } from './care-tips';
import { DeleteAccountDialog } from './delete-account-dialog';
import { MedicineSchedule } from './medicine-schedule';
import { ProfileCard } from './profile-card';
import { VerifyEmailBanner } from './verify-email-banner';
import './account-page.css';

export type Profile = {
  displayName?: string | null;
  accountType?: AccountType;
  governorate?: string | null;
  professional?: { specialty?: number | null; subSpecialty?: string | null; verificationStatus?: string };
};

const copy = {
  ar: {
    hello: 'أهلا', patientSpace: 'فضاء المريض', proSpace: 'الفضاء المهني', signOut: 'خروج',
    loading: 'قاعد نحضّرو فضاءك…', signedOut: 'لازمك تدخل باش تشوف فضاءك.', login: 'دخول',
    profileError: 'ما نجّمناش نجيبو معلومات حسابك توّا. أدوات المريض تخدم عادي.',
    searchSoonTitle: 'البحث على المهنيين قريب',
    searchSoonText: 'المهنيين مازالوا موش مسجّلين. باش نعلموك أوّل ما يولّيو متوفّرين في ولايتك.',
    tabs: ['جدول الدواء', 'قبل الموعد', 'نصائح'],
    proStatus: 'حالة البروفايل', pending: 'في انتظار التثبّت', verified: 'متثبّت منو',
    proPendingText: 'بروفايلك موش منشور. باش نتصلو بيك باش نطلبو الوثائق (الشهادة، الترخيص…) قبل النشر.',
    specialty: 'الاختصاص',
    completeTitle: 'حسابك موش كامل', completeText: 'قلّنا إذا إنتي مريض ولا مهني صحّة باش نحضّرولك الفضاء المناسب.', completeButton: 'كمّل حسابي',
  },
  fr: {
    hello: 'Bonjour', patientSpace: 'Espace patient', proSpace: 'Espace professionnel', signOut: 'Se déconnecter',
    loading: 'Préparation de votre espace…', signedOut: 'Connectez-vous pour accéder à votre espace.', login: 'Se connecter',
    profileError: 'Impossible de charger votre profil pour le moment. Les outils patient restent disponibles.',
    searchSoonTitle: 'La recherche de professionnels arrive bientôt',
    searchSoonText: 'Les professionnels ne sont pas encore répertoriés. Nous vous préviendrons dès qu’ils seront disponibles dans votre gouvernorat.',
    tabs: ['Planning des médicaments', 'Avant un rendez-vous', 'Conseils aidants'],
    proStatus: 'Statut du profil', pending: 'En attente de vérification', verified: 'Vérifié',
    proPendingText: 'Votre profil n’est pas publié. Nous vous contacterons pour demander vos documents (diplôme, autorisation d’exercer…) avant toute publication.',
    specialty: 'Spécialité',
    completeTitle: 'Votre compte n’est pas finalisé', completeText: 'Dites-nous si vous êtes patient ou professionnel de santé pour préparer le bon espace.', completeButton: 'Finaliser mon compte',
  },
};

const tabIcons = [Pill, CalendarCheck, HandHeart];

type Props = { language: Language; onLogin: () => void; onSignedOut: () => void; onDeleted: () => void; onCompleteProfile: () => void };

export function AccountPage({ language, onLogin, onSignedOut, onDeleted, onCompleteProfile }: Props) {
  const t = copy[language];
  const { user, loading, signOut } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [emailVerified, setEmailVerified] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        // Finish a sign-up whose profile call failed earlier.
        const pending = localStorage.getItem(PENDING_PROFILE_KEY);
        if (pending) await saveProfile(JSON.parse(pending) as ProfileInput).catch(() => undefined);
        const me = await apiFetch<{ emailVerified: boolean; profile?: Profile }>('/me');
        if (!cancelled) {
          setProfile(me.profile ?? {});
          setEmailVerified(me.emailVerified);
        }
      } catch {
        if (!cancelled) {
          setProfileError(true);
          // Fall back to what was entered at sign-up, if it is still on this device.
          try {
            const pending = localStorage.getItem(PENDING_PROFILE_KEY);
            if (pending) setProfile(JSON.parse(pending) as Profile);
          } catch { /* ignore */ }
        }
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  // The link opens in another tab: check again when the user comes back to this one.
  useEffect(() => {
    if (!user || emailVerified) return;
    let cancelled = false;
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const me = await apiFetch<{ emailVerified: boolean }>('/me');
        if (!me.emailVerified || cancelled) return;
        setEmailVerified(true);
        await user.getIdToken(true); // so the next API calls carry the verified address
      } catch { /* the banner stays; checked again next time */ }
    };
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [user, emailVerified]);

  if (loading || (user && !profile && !profileError)) {
    return <div className="container account-page"><p className="account-muted">{t.loading}</p></div>;
  }
  if (!user) {
    return (
      <div className="container account-page account-signed-out">
        <p>{t.signedOut}</p>
        <button type="button" className="btn btn-primary" onClick={onLogin}>{t.login}</button>
      </div>
    );
  }

  const isPro = profile?.accountType === 'professional';
  const name = profile?.displayName || user.displayName || user.email || '';
  const pro = profile?.professional;
  const specialtyName = pro?.specialty != null ? services[language][pro.specialty] : null;
  const subName = reeducationTypes.find(r => r.id === pro?.subSpecialty)?.[language];

  return (
    <div className="container account-page" data-testid="account-page">
      <header className="account-head">
        <div>
          <span className="section-kicker">{isPro ? t.proSpace : t.patientSpace}</span>
          <h1 className="display-title">{t.hello} {name}</h1>
        </div>
        <button type="button" className="btn btn-quiet" onClick={async () => { await signOut(); onSignedOut(); }} data-testid="button-sign-out">
          <LogOut aria-hidden="true" />{t.signOut}
        </button>
      </header>

      {profileError && <p className="account-warning" role="status">{t.profileError}</p>}

      {!emailVerified && <VerifyEmailBanner language={language} user={user} />}

      {/* e.g. a first Google sign-in where the dialog was closed before choosing patient/professional */}
      {!profileError && profile && !profile.accountType && (
        <section className="account-card account-complete" data-testid="account-complete">
          <h2>{t.completeTitle}</h2>
          <p>{t.completeText}</p>
          <button type="button" className="btn btn-primary" onClick={onCompleteProfile} data-testid="button-complete-profile">{t.completeButton}</button>
        </section>
      )}

      {isPro ? (
        <section className="account-card">
          <h2>{t.proStatus}</h2>
          <p className={`account-status ${pro?.verificationStatus === 'verified' ? 'ok' : 'pending'}`}>
            {pro?.verificationStatus === 'verified' ? <BadgeCheck aria-hidden="true" /> : <Clock aria-hidden="true" />}
            {pro?.verificationStatus === 'verified' ? t.verified : t.pending}
          </p>
          {pro?.verificationStatus !== 'verified' && <p>{t.proPendingText}</p>}
          <dl className="account-details">
            {specialtyName && <><dt>{t.specialty}</dt><dd>{specialtyName}{subName ? ` — ${subName}` : ''}</dd></>}
          </dl>
        </section>
      ) : (
        <>
          <section className="account-soon">
            <Search aria-hidden="true" />
            <div><h2>{t.searchSoonTitle}</h2><p>{t.searchSoonText}</p></div>
          </section>
          <div className="account-tabs" role="tablist">
            {t.tabs.map((label, index) => {
              const Icon = tabIcons[index];
              return (
                <button key={label} type="button" role="tab" aria-selected={tab === index} className={tab === index ? 'on' : ''} onClick={() => setTab(index)} data-testid={`tab-account-${index}`}>
                  <Icon aria-hidden="true" />{label}
                </button>
              );
            })}
          </div>
          <div className="account-panel" role="tabpanel">
            {tab === 0 && <MedicineSchedule language={language} />}
            {tab === 1 && <AppointmentChecklist language={language} catNames={services[language]} />}
            {tab === 2 && <CareTips language={language} />}
          </div>
        </>
      )}

      <ProfileCard
        language={language}
        email={user.email ?? ''}
        profile={profile}
        editable={!profileError && !!profile?.accountType}
        onSaved={setProfile}
        onDelete={() => setDeleting(true)}
      />
      {deleting && <DeleteAccountDialog
        language={language}
        user={user}
        onClose={() => setDeleting(false)}
        onDeleted={async () => { onDeleted(); await signOut(); }}
      />}
    </div>
  );
}
