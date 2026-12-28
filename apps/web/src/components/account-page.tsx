import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, HandHeart, LogOut, Pill, Search, ShieldCheck } from 'lucide-react';

import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { type AccountType, type Language, services } from '../lib/catalog';
import { AppointmentChecklist } from './appointment-checklist';
import { PENDING_PROFILE_KEY, type ProfileInput, saveProfile } from './auth-dialog';
import { CareTips } from './care-tips';
import { DeleteAccountDialog } from './delete-account-dialog';
import { ListingCard } from './listing-card';
import { MedicineSchedule } from './medicine-schedule';
import { ProProfileCard } from './pro-profile-card';
import { ProfileCard } from './profile-card';
import { RequestsCard } from './requests-card';
import { type Billing, SubscriptionCard } from './subscription-card';
import { VerificationCard } from './verification-card';
import { VerifyEmailBanner } from './verify-email-banner';
import './account-page.css';

export type ProfessionalProfile = {
  specialty?: number | null;
  subSpecialty?: string | null;
  verificationStatus?: string;
  rejectionReason?: string;
  bio?: string;
  languages?: string[];
  area?: string;
  phone?: string | null;
  whatsapp?: string | null;
  listingConsent?: boolean;
  unpublished?: boolean;
  unpublishedReason?: string;
};

export type Profile = {
  displayName?: string | null;
  accountType?: AccountType;
  governorate?: string | null;
  professional?: ProfessionalProfile;
};

const copy = {
  ar: {
    hello: 'أهلا', patientSpace: 'فضاء المريض', proSpace: 'الفضاء المهني', signOut: 'خروج', admin: 'فضاء المسؤولين',
    loading: 'قاعد نحضّرو فضاءك…', signedOut: 'لازمك تدخل باش تشوف فضاءك.', login: 'دخول',
    profileError: 'ما نجّمناش نجيبو معلومات حسابك توّا. أدوات المريض تخدم عادي.',
    searchSoonTitle: 'البحث على المهنيين قريب',
    searchSoonText: 'المهنيين مازالوا موش مسجّلين. باش نعلموك أوّل ما يولّيو متوفّرين في ولايتك.',
    searchTitle: 'لوّج على مهني', searchText: 'البحث يورّيك المهنيين اللي ثبّتنا من وثائقهم وقبلو يتنشرو.', searchButton: 'لوّج',
    tabs: ['جدول الدواء', 'قبل الموعد', 'نصائح'],
    completeTitle: 'حسابك موش كامل', completeText: 'قلّنا إذا إنتي مريض ولا مهني صحّة باش نحضّرولك الفضاء المناسب.', completeButton: 'كمّل حسابي',
  },
  fr: {
    hello: 'Bonjour', patientSpace: 'Espace patient', proSpace: 'Espace professionnel', signOut: 'Se déconnecter', admin: 'Espace administrateur',
    loading: 'Préparation de votre espace…', signedOut: 'Connectez-vous pour accéder à votre espace.', login: 'Se connecter',
    profileError: 'Impossible de charger votre profil pour le moment. Les outils patient restent disponibles.',
    searchSoonTitle: 'La recherche de professionnels arrive bientôt',
    searchSoonText: 'Les professionnels ne sont pas encore répertoriés. Nous vous préviendrons dès qu’ils seront disponibles dans votre gouvernorat.',
    searchTitle: 'Trouver un professionnel', searchText: 'La recherche montre les professionnels dont nous avons vérifié les documents et qui ont accepté d’être publiés.', searchButton: 'Rechercher',
    tabs: ['Planning des médicaments', 'Avant un rendez-vous', 'Conseils aidants'],
    completeTitle: 'Votre compte n’est pas finalisé', completeText: 'Dites-nous si vous êtes patient ou professionnel de santé pour préparer le bon espace.', completeButton: 'Finaliser mon compte',
  },
};

const tabIcons = [Pill, CalendarCheck, HandHeart];

type Props = { language: Language; onLogin: () => void; onSignedOut: () => void; onDeleted: () => void; onCompleteProfile: () => void; onOpenAdmin: () => void; onSearch: () => void };

export function AccountPage({ language, onLogin, onSignedOut, onDeleted, onCompleteProfile, onOpenAdmin, onSearch }: Props) {
  const t = copy[language];
  const { user, loading, signOut } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [emailVerified, setEmailVerified] = useState(true);
  const [admin, setAdmin] = useState(false);
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [billing, setBilling] = useState<Billing | null>(null);
  const [billingFailed, setBillingFailed] = useState(false);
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
        const me = await apiFetch<{ emailVerified: boolean; admin: boolean; searchEnabled: boolean; profile?: Profile }>('/me');
        if (!cancelled) {
          setProfile(me.profile ?? {});
          setEmailVerified(me.emailVerified);
          setAdmin(me.admin);
          setSearchEnabled(me.searchEnabled);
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

  const isPro = profile?.accountType === 'professional';
  const loadBilling = useCallback(async () => {
    try {
      setBilling(await apiFetch<Billing>('/professional/payments'));
      setBillingFailed(false);
    } catch { setBillingFailed(true); }
  }, []);
  useEffect(() => { if (user && isPro && !profileError) loadBilling(); }, [user, isPro, profileError, loadBilling]);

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

  const name = profile?.displayName || user.displayName || user.email || '';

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

      {admin && <button type="button" className="btn btn-quiet account-admin-link" onClick={onOpenAdmin} data-testid="button-open-admin"><ShieldCheck aria-hidden="true" />{t.admin}</button>}

      {/* e.g. a first Google sign-in where the dialog was closed before choosing patient/professional */}
      {!profileError && profile && !profile.accountType && (
        <section className="account-card account-complete" data-testid="account-complete">
          <h2>{t.completeTitle}</h2>
          <p>{t.completeText}</p>
          <button type="button" className="btn btn-primary" onClick={onCompleteProfile} data-testid="button-complete-profile">{t.completeButton}</button>
        </section>
      )}

      {isPro ? (
        <>
          {profile?.professional?.verificationStatus === 'verified' && !profile.professional.unpublished && <RequestsCard language={language} received />}
          <VerificationCard language={language} uid={user.uid} professional={profile?.professional ?? {}} onChanged={setProfile} />
          <ProProfileCard language={language} professional={profile?.professional ?? {}} onSaved={setProfile} />
          <SubscriptionCard language={language} billing={billing} failed={billingFailed} onRefresh={loadBilling}
            canPay={profile?.professional?.verificationStatus === 'verified' && !profile.professional.unpublished} />
          <ListingCard language={language} uid={user.uid} professional={profile?.professional ?? {}} unpaid={!!billing?.required && !billing.paidUntil} searchEnabled={searchEnabled} onChanged={setProfile} />
        </>
      ) : (
        <>
          <section className="account-soon">
            <Search aria-hidden="true" />
            {searchEnabled ? (
              <div>
                <h2>{t.searchTitle}</h2><p>{t.searchText}</p>
                <button type="button" className="btn btn-primary" onClick={onSearch} data-testid="button-account-search">{t.searchButton}</button>
              </div>
            ) : <div><h2>{t.searchSoonTitle}</h2><p>{t.searchSoonText}</p></div>}
          </section>
          {profile?.accountType === 'patient' && <RequestsCard language={language} received={false} />}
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
