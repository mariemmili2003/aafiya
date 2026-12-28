import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

import { apiFetch } from '../lib/api';
import type { Language } from '../lib/catalog';
import type { ProfessionalProfile, Profile } from './account-page';

const copy = {
  ar: {
    title: 'نشر بروفايلي',
    consent: 'نوافق إلّي Afiya تنشر للعموم: اسمي، اختصاصي، ولايتي، التقديم، اللغات، المنطقة ولا العنوان، والنوامر اللي حطّيتهم في بروفايلي المهني.',
    withdraw: 'الإيميل والوثائق متاعك ما يتنشروش. تنجّم تنحّي الموافقة وقتلي تحبّ، وبروفايلك يتنحّى في وقتها.',
    fillFirst: 'كمّل بروفايلك المهني قبل، باش تعرف شنوّة باش يتنشر.',
    published: 'منشور', hidden: 'موش منشور',
    waiting: 'باش يتنشر كي نتثبّتو من الوثائق متاعك.', searchOff: 'البحث مازال مسكّر. بروفايلك يظهر كي يتحلّ.',
    unpaid: 'باش يتنشر، يلزمك اشتراك يخدم.',
    unpublished: 'فريق Afiya نحّى بروفايلك من البحث. السبب:', view: 'شوف بروفايلي كيما يشوفوه العايلات',
    error: 'ما نجّمناش نسجّلو اختيارك. عاود جرّب.',
  },
  fr: {
    title: 'Publication de mon profil',
    consent: 'J’accepte qu’Afiya publie, visibles par tous : mon nom, ma spécialité, mon gouvernorat, ma présentation, mes langues, ma zone ou adresse, et les numéros indiqués dans mon profil professionnel.',
    withdraw: 'Votre e-mail et vos documents ne sont jamais publiés. Vous pouvez retirer votre accord à tout moment : votre profil disparaît aussitôt.',
    fillFirst: 'Complétez d’abord votre profil professionnel, pour savoir ce qui sera publié.',
    published: 'Publié', hidden: 'Non publié',
    waiting: 'Il sera publié une fois vos documents vérifiés.', searchOff: 'La recherche n’est pas encore ouverte. Votre profil y apparaîtra à l’ouverture.',
    unpaid: 'Il sera publié dès que votre abonnement sera actif.',
    unpublished: 'L’équipe d’Afiya a retiré votre profil de la recherche. Motif :', view: 'Voir mon profil comme les familles',
    error: 'Votre choix n’a pas été enregistré. Réessayez.',
  },
};

type Props = { language: Language; uid: string; professional: ProfessionalProfile; unpaid: boolean; searchEnabled: boolean; onChanged: (profile: Profile) => void };

/** The professional agrees to be listed in the search, or withdraws (issue #18). */
export function ListingCard({ language, uid, professional, unpaid, searchEnabled, onChanged }: Props) {
  const t = copy[language];
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const consent = professional.listingConsent === true;
  const filled = !!professional.bio;
  // Same rule as listingOf in functions/src/listing.ts.
  const allowed = consent && filled && professional.verificationStatus === 'verified' && !professional.unpublished;
  const listed = allowed && !unpaid;
  const visible = listed && searchEnabled;
  const Icon = visible ? Eye : EyeOff;

  async function change(value: boolean) {
    setFailed(false);
    setBusy(true);
    try {
      onChanged((await apiFetch<{ profile: Profile }>('/professional/listing', { method: 'PUT', body: JSON.stringify({ consent: value }) })).profile);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }

  return (
    <section className="account-card account-profile" data-testid="listing">
      <h2>{t.title}</h2>
      <p className={`account-status ${visible ? 'ok' : 'pending'}`} data-testid="listing-status"><Icon aria-hidden="true" />{visible ? t.published : t.hidden}</p>
      {professional.unpublished && <p className="verification-reason"><strong>{t.unpublished}</strong> <bdi>{professional.unpublishedReason}</bdi></p>}
      {consent && !professional.unpublished && professional.verificationStatus !== 'verified' && <p>{t.waiting}</p>}
      {allowed && unpaid && <p>{t.unpaid}</p>}
      {listed && !searchEnabled && <p>{t.searchOff}</p>}
      {!filled && <p>{t.fillFirst}</p>}
      <label className="auth-consent listing-consent">
        <input type="checkbox" checked={consent} disabled={busy || !filled} onChange={event => change(event.target.checked)} data-testid="checkbox-listing" />
        <span>{t.consent}</span>
      </label>
      <p className="verification-hint">{t.withdraw}</p>
      {failed && <p className="account-error" role="alert">{t.error}</p>}
      {visible && <div className="account-actions"><a className="btn btn-quiet" href={`/pro/${uid}`} target="_blank" rel="noreferrer" data-testid="link-my-listing">{t.view}</a></div>}
    </section>
  );
}
