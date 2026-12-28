import { type FormEvent, useId, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

import { apiFetch } from '../lib/api';
import { type Language, governorates } from '../lib/catalog';
import type { Profile } from './account-page';

const copy = {
  ar: {
    title: 'معلوماتي', name: 'الاسم واللقب', governorate: 'الولاية', email: 'الإيميل', none: 'موش محدّدة',
    optional: '(اختياري)', choose: 'اختار…', edit: 'بدّل معلوماتي', save: 'سجّل', cancel: 'بطّل', saved: 'تسجّلت التبديلات.',
    nameRequired: 'اكتب الاسم واللقب.', governorateRequired: 'اختار الولاية.', error: 'ما نجّمناش نسجّلو التبديلات. عاود جرّب.',
    remove: 'افسخ حسابي', nameLocked: 'ثبّتنا من الوثائق بالاسم هذا، وما تنجّمش تبدّلو توّا.',
  },
  fr: {
    title: 'Mes informations', name: 'Nom et prénom', governorate: 'Gouvernorat', email: 'E-mail', none: 'Non précisé',
    optional: '(facultatif)', choose: 'Choisir…', edit: 'Modifier mes informations', save: 'Enregistrer', cancel: 'Annuler', saved: 'Modifications enregistrées.',
    nameRequired: 'Indiquez votre nom et prénom.', governorateRequired: 'Choisissez votre gouvernorat.', error: 'Impossible d’enregistrer les modifications. Réessayez.',
    remove: 'Supprimer mon compte', nameLocked: 'Vos documents sont liés à ce nom : il ne peut plus être modifié.',
  },
};

type Props = {
  language: Language;
  email: string;
  profile: Profile | null;
  /** False while the profile is unknown or the account type is not chosen yet. */
  editable: boolean;
  onSaved: (profile: Profile) => void;
  onDelete: () => void;
};

export function ProfileCard({ language, email, profile, editable, onSaved, onDelete }: Props) {
  const t = copy[language];
  const uid = useId();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [error, setError] = useState<'nameRequired' | 'governorateRequired' | 'error' | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const isPro = profile?.accountType === 'professional';
  // Same rule as the API: the documents were checked against this name.
  const nameLocked = ['submitted', 'verified'].includes(profile?.professional?.verificationStatus ?? '');

  function startEditing() {
    setName(profile?.displayName ?? '');
    setGovernorate(profile?.governorate ?? '');
    setError(null);
    setSaved(false);
    setEditing(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) { setError('nameRequired'); return; }
    if (isPro && !governorate) { setError('governorateRequired'); return; }
    setError(null);
    setBusy(true);
    try {
      const result = await apiFetch<{ profile: Profile }>('/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName: name.trim(), governorate: governorate || null }),
      });
      onSaved(result.profile);
      setEditing(false);
      setSaved(true);
    } catch { setError('error'); }
    finally { setBusy(false); }
  }

  return (
    <section className="account-card account-profile" data-testid="account-profile">
      <h2>{t.title}</h2>
      {editing ? (
        <form className="auth-form" onSubmit={submit} noValidate>
          <label className="auth-field" htmlFor={`${uid}-name`}><span>{t.name}</span>
            <input id={`${uid}-name`} value={name} onChange={e => setName(e.target.value)} autoComplete="name" maxLength={80} autoFocus={!nameLocked} disabled={nameLocked} data-testid="input-edit-name" />
            {nameLocked && <small>{t.nameLocked}</small>}
          </label>
          <label className="auth-field" htmlFor={`${uid}-gov`}><span>{t.governorate}{!isPro && <small> {t.optional}</small>}</span>
            <select id={`${uid}-gov`} value={governorate} onChange={e => setGovernorate(e.target.value)} data-testid="select-edit-governorate">
              <option value="">{t.choose}</option>
              {governorates.map(g => <option key={g.id} value={g.id}>{g[language]}</option>)}
            </select>
          </label>
          {error && <p className="account-error" role="alert">{t[error]}</p>}
          <div className="account-actions">
            <button type="submit" className="btn btn-primary" disabled={busy} data-testid="button-save-profile">{t.save}</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => setEditing(false)} data-testid="button-cancel-edit">{t.cancel}</button>
          </div>
        </form>
      ) : (
        <>
          <dl className="account-details">
            {profile?.displayName && <><dt>{t.name}</dt><dd>{profile.displayName}</dd></>}
            {editable && <><dt>{t.governorate}</dt><dd>{governorates.find(g => g.id === profile?.governorate)?.[language] ?? t.none}</dd></>}
            <dt>{t.email}</dt><dd><bdi dir="ltr">{email}</bdi></dd>
          </dl>
          {saved && <p className="account-success" role="status">{t.saved}</p>}
          <div className="account-actions">
            {editable && <button type="button" className="btn btn-quiet" onClick={startEditing} data-testid="button-edit-profile"><Pencil aria-hidden="true" />{t.edit}</button>}
            <button type="button" className="btn account-delete" onClick={onDelete} data-testid="button-delete-account"><Trash2 aria-hidden="true" />{t.remove}</button>
          </div>
        </>
      )}
    </section>
  );
}
