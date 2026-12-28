import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Flag, MapPin, MessageCircle, Phone, Send } from 'lucide-react';

import { ApiError, apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { type Language, spokenLanguages } from '../lib/catalog';
import { type Provider, governorateLabel, specialtyLabel } from '../lib/providers';
import { ReportDialog } from './report-dialog';
import { RequestDialog } from './request-dialog';
import './account-page.css';
import './provider.css';

const copy = {
  ar: {
    back: 'رجوع للبحث', loading: 'لحظة…', loadError: 'ما نجّمناش نجيبو البروفايل. حلّ الصفحة من جديد.',
    notFound: 'البروفايل هذا ما لقيناهش', notFoundText: 'ينجّم يكون تنحّى، ولا الرابط غالط.',
    verified: 'وثائقو متثبّت منهم', verifiedText: 'معناها فريق Afiya شاف الوثائق متاعو. ما هوش ضمان على جودة الخدمة.',
    about: 'التقديم', languages: 'اللغات', area: 'المنطقة ولا العنوان', separator: '، ',
    call: 'كلّم', whatsapp: 'واتساب', noContact: 'المهني هذا ما نشرش نومرو. ابعثلو طلب وهو يتّصل بيك.',
    request: 'ابعث طلب', requestSent: 'طلبك تبعث. الجواب تلقاه في', mySpace: 'فضائي',
    report: 'بلّغ على البروفايل هذا', reportSent: 'وصلنا التبليغ متاعك، وباش يشوفو فريق Afiya. يعيّشك.',
  },
  fr: {
    back: 'Retour à la recherche', loading: 'Un instant…', loadError: 'Impossible de charger ce profil. Rechargez la page.',
    notFound: 'Profil introuvable', notFoundText: 'Il a peut-être été retiré, ou le lien est incorrect.',
    verified: 'Documents vérifiés', verifiedText: 'L’équipe d’Afiya a examiné ses documents. Ce n’est pas une garantie sur la qualité du service.',
    about: 'Présentation', languages: 'Langues parlées', area: 'Zone ou adresse', separator: ', ',
    call: 'Appeler', whatsapp: 'WhatsApp', noContact: 'Ce professionnel n’a pas publié de numéro. Envoyez-lui une demande : c’est lui qui vous appelle.',
    request: 'Envoyer une demande', requestSent: 'Votre demande est envoyée. Vous trouverez la réponse dans', mySpace: 'Mon espace',
    report: 'Signaler ce profil', reportSent: 'Votre signalement est envoyé. L’équipe d’Afiya va l’examiner. Merci.',
  },
};

type Props = { language: Language; id: string; onBack: () => void; onOpenSpace: () => void; onLogin: () => void };

/** Public page of one professional: /pro/:id */
export function ProviderPage({ language, id, onBack, onOpenSpace, onLogin }: Props) {
  const t = copy[language];
  const { user } = useAuth();
  const [provider, setProvider] = useState<Provider | null>(null);
  const [failure, setFailure] = useState<'notFound' | 'loadError' | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ provider: Provider }>(`/providers/${id}`)
      .then(result => { if (!cancelled) setProvider(result.provider); })
      .catch(err => { if (!cancelled) setFailure(err instanceof ApiError && err.status === 404 ? 'notFound' : 'loadError'); });
    return () => { cancelled = true; };
  }, [id]);

  const heading = failure === 'notFound' ? t.notFound : provider?.displayName;
  useEffect(() => { document.title = heading ? `${heading} — Afiya` : 'Afiya'; }, [heading]);

  // Search engines must not list these pages until the team approves it (issue #21).
  useEffect(() => {
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]'); // in index.html
    if (!robots) return;
    const previous = robots.content;
    robots.content = 'noindex';
    return () => { robots.content = previous; };
  }, []);

  const Back = language === 'ar' ? ArrowRight : ArrowLeft;
  return (
    <div className="container account-page provider-page" data-testid="provider-page">
      <button type="button" className="auth-link provider-back" onClick={onBack}><Back aria-hidden="true" />{t.back}</button>
      {failure === 'notFound' ? (
        <div data-testid="provider-not-found"><h1 className="display-title">{t.notFound}</h1><p className="account-muted">{t.notFoundText}</p></div>
      ) : failure ? <p className="account-warning" role="alert">{t.loadError}</p>
        : !provider ? <p className="account-muted">{t.loading}</p> : (
          <>
            <h1 className="display-title"><bdi>{provider.displayName}</bdi></h1>
            <p className="provider-specialty">{specialtyLabel(provider, language)}</p>
            <p className="provider-place"><MapPin aria-hidden="true" /><span>{governorateLabel(provider.governorate, language)}</span></p>
            <section className="account-card">
              <p className="provider-verified"><BadgeCheck aria-hidden="true" />{t.verified}</p>
              <p className="provider-verified-text">{t.verifiedText}</p>
              {!provider.phone && !provider.whatsapp && <p className="account-muted">{t.noContact}</p>}
              <div className="account-actions">
                {!requested && <button type="button" className="btn btn-primary" onClick={() => user ? setRequesting(true) : onLogin()} data-testid="button-request"><Send aria-hidden="true" />{t.request}</button>}
                {provider.phone && <a className="btn btn-quiet" href={`tel:${provider.phone}`} data-testid="link-call"><Phone aria-hidden="true" />{t.call} <bdi dir="ltr">{provider.phone}</bdi></a>}
                {provider.whatsapp && <a className="btn btn-quiet" href={`https://wa.me/${provider.whatsapp.slice(1)}`} target="_blank" rel="noreferrer" data-testid="link-whatsapp"><MessageCircle aria-hidden="true" />{t.whatsapp} <bdi dir="ltr">{provider.whatsapp}</bdi></a>}
              </div>
              {requested && <p className="account-success" role="status" data-testid="request-sent">{t.requestSent} <button type="button" className="auth-link" onClick={onOpenSpace}>{t.mySpace}</button>.</p>}
              <dl className="account-details">
                <dt>{t.about}</dt><dd className="pro-bio" dir="auto">{provider.bio}</dd>
                <dt>{t.languages}</dt><dd>{spokenLanguages.filter(spoken => provider.languages.includes(spoken.id)).map(spoken => spoken[language]).join(t.separator)}</dd>
                <dt>{t.area}</dt><dd><bdi>{provider.area}</bdi></dd>
              </dl>
            </section>
            {reported ? <p className="account-success provider-reported" role="status">{t.reportSent}</p>
              : <button type="button" className="auth-link provider-report" onClick={() => user ? setReporting(true) : onLogin()} data-testid="button-report"><Flag aria-hidden="true" />{t.report}</button>}
            {requesting && <RequestDialog language={language} providerId={id} providerName={provider.displayName} onClose={() => setRequesting(false)} onSent={() => { setRequesting(false); setRequested(true); }} />}
            {reporting && <ReportDialog language={language} providerId={id} onClose={() => setReporting(false)} onSent={() => { setReporting(false); setReported(true); }} />}
          </>
        )}
    </div>
  );
}
