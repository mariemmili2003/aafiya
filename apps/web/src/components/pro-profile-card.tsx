import { type FormEvent, useId, useState } from 'react';
import { Pencil } from 'lucide-react';

import { ApiError, apiFetch } from '../lib/api';
import { type Language, spokenLanguages } from '../lib/catalog';
import type { ProfessionalProfile, Profile } from './account-page';

const copy = {
  ar: {
    title: 'بروفايلي المهني', intro: 'المعلومات هذي يشوفوها العايلات كان إذا توافق على النشر لوطة، ومن بعد ما نتثبّتو من الوثائق متاعك.',
    bio: 'قدّم روحك', bioHint: 'خبرتك، شنوّة تعمل، ومع شكون تخدم. ما تكتبش معلومات على مرضى.',
    languages: 'اللغات اللي تحكيها', area: 'المنطقة ولا العنوان', areaHint: 'مثلا: سهلول، سوسة، ولا المناطق اللي تتنقّل ليها.',
    phone: 'تليفون للعموم', whatsapp: 'واتساب للعموم', optional: '(اختياري)', phoneHint: 'أكتبو كان إذا تقبل العايلات يشوفوه.',
    fill: 'كمّل بروفايلي', edit: 'بدّل بروفايلي', save: 'سجّل', cancel: 'بطّل', saved: 'تسجّل بروفايلك.', listSeparator: '، ',
    errors: {
      bio: 'أكتب تقديم قصير.', languages: 'اختار لغة وحدة على الأقل.', area: 'أكتب المنطقة ولا العنوان.',
      phone: 'نومرو التليفون لازم يكون تونسي، فيه 8 أرقام.', whatsapp: 'نومرو الواتساب لازم يكون تونسي، فيه 8 أرقام.',
      generic: 'ما نجّمناش نسجّلو البروفايل. عاود جرّب.',
    } as Record<string, string>,
  },
  fr: {
    title: 'Mon profil professionnel', intro: 'Les familles voient ces informations seulement si vous acceptez la publication ci-dessous, et une fois vos documents vérifiés.',
    bio: 'Présentation', bioHint: 'Votre expérience, ce que vous proposez et à qui. N’écrivez rien sur vos patients.',
    languages: 'Langues parlées', area: 'Zone ou adresse', areaHint: 'Par exemple : Sahloul, Sousse, ou les zones où vous vous déplacez.',
    phone: 'Téléphone public', whatsapp: 'WhatsApp public', optional: '(facultatif)', phoneHint: 'Seulement si vous acceptez que les familles le voient.',
    fill: 'Compléter mon profil', edit: 'Modifier mon profil', save: 'Enregistrer', cancel: 'Annuler', saved: 'Profil enregistré.', listSeparator: ', ',
    errors: {
      bio: 'Écrivez une courte présentation.', languages: 'Choisissez au moins une langue.', area: 'Indiquez votre zone ou votre adresse.',
      phone: 'Le téléphone doit être un numéro tunisien à 8 chiffres.', whatsapp: 'Le numéro WhatsApp doit être un numéro tunisien à 8 chiffres.',
      generic: 'Impossible d’enregistrer le profil. Réessayez.',
    } as Record<string, string>,
  },
};

type Props = { language: Language; professional: ProfessionalProfile; onSaved: (profile: Profile) => void };

export function ProProfileCard({ language, professional, onSaved }: Props) {
  const t = copy[language];
  const uid = useId();
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [area, setArea] = useState('');
  const [languages, setLanguages] = useState<string[]>([]);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const filled = !!professional.bio;

  function startEditing() {
    setBio(professional.bio ?? '');
    setArea(professional.area ?? '');
    setLanguages(professional.languages ?? []);
    setPhone(professional.phone ?? '');
    setWhatsapp(professional.whatsapp ?? '');
    setError(null);
    setSaved(false);
    setEditing(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      // The API checks every field and names the first one that is wrong.
      const result = await apiFetch<{ profile: Profile }>('/professional/profile', {
        method: 'PUT',
        body: JSON.stringify({ bio, area, languages, phone, whatsapp }),
      });
      onSaved(result.profile);
      setEditing(false);
      setSaved(true);
    } catch (err) {
      const field = err instanceof ApiError ? String(err.body.error) : '';
      setError(t.errors[field] ? field : 'generic');
    } finally { setBusy(false); }
  }

  const toggle = (id: string) => setLanguages(current => current.includes(id) ? current.filter(other => other !== id) : [...current, id]);

  return (
    <section className="account-card account-profile" data-testid="pro-profile">
      <h2>{t.title}</h2>
      <p>{t.intro}</p>
      {editing ? (
        <form className="auth-form" onSubmit={submit} noValidate>
          <label className="auth-field" htmlFor={`${uid}-bio`}><span>{t.bio}</span>
            <textarea id={`${uid}-bio`} value={bio} onChange={e => setBio(e.target.value)} rows={5} maxLength={600} autoFocus data-testid="input-pro-bio" />
            <small>{t.bioHint}</small>
          </label>
          <fieldset className="pro-languages">
            <legend>{t.languages}</legend>
            {spokenLanguages.map(spoken => (
              <label key={spoken.id}>
                <input type="checkbox" checked={languages.includes(spoken.id)} onChange={() => toggle(spoken.id)} data-testid={`checkbox-language-${spoken.id}`} />
                {spoken[language]}
              </label>
            ))}
          </fieldset>
          <label className="auth-field" htmlFor={`${uid}-area`}><span>{t.area}</span>
            <input id={`${uid}-area`} value={area} onChange={e => setArea(e.target.value)} maxLength={160} data-testid="input-pro-area" />
            <small>{t.areaHint}</small>
          </label>
          <label className="auth-field" htmlFor={`${uid}-phone`}><span>{t.phone}<small> {t.optional}</small></span>
            <input id={`${uid}-phone`} type="tel" dir="ltr" value={phone} onChange={e => setPhone(e.target.value)} maxLength={20} data-testid="input-pro-phone" />
            <small>{t.phoneHint}</small>
          </label>
          <label className="auth-field" htmlFor={`${uid}-whatsapp`}><span>{t.whatsapp}<small> {t.optional}</small></span>
            <input id={`${uid}-whatsapp`} type="tel" dir="ltr" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} maxLength={20} data-testid="input-pro-whatsapp" />
            <small>{t.phoneHint}</small>
          </label>
          {error && <p className="account-error" role="alert">{t.errors[error]}</p>}
          <div className="account-actions">
            <button type="submit" className="btn btn-primary" disabled={busy} data-testid="button-save-pro">{t.save}</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => setEditing(false)}>{t.cancel}</button>
          </div>
        </form>
      ) : (
        <>
          {filled && <dl className="account-details">
            <dt>{t.bio}</dt><dd className="pro-bio">{professional.bio}</dd>
            <dt>{t.languages}</dt><dd>{spokenLanguages.filter(spoken => professional.languages?.includes(spoken.id)).map(spoken => spoken[language]).join(t.listSeparator)}</dd>
            <dt>{t.area}</dt><dd>{professional.area}</dd>
            {professional.phone && <><dt>{t.phone}</dt><dd><bdi dir="ltr">{professional.phone}</bdi></dd></>}
            {professional.whatsapp && <><dt>{t.whatsapp}</dt><dd><bdi dir="ltr">{professional.whatsapp}</bdi></dd></>}
          </dl>}
          {saved && <p className="account-success" role="status">{t.saved}</p>}
          <div className="account-actions">
            <button type="button" className={`btn ${filled ? 'btn-quiet' : 'btn-primary'}`} onClick={startEditing} data-testid="button-edit-pro"><Pencil aria-hidden="true" />{filled ? t.edit : t.fill}</button>
          </div>
        </>
      )}
    </section>
  );
}
