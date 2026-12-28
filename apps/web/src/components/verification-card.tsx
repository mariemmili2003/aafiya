import { type ChangeEvent, useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Clock, FileText, Trash2, Upload, XCircle } from 'lucide-react';

import { ApiError, apiFetch } from '../lib/api';
import { type DocumentKind, type Language, documentLabel, documentNames, reeducationTypes, requiredDocuments, services } from '../lib/catalog';
import type { ProfessionalProfile, Profile } from './account-page';

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_FILES = 3;

const copy = {
  ar: {
    title: 'التثبّت من بروفايلي', specialty: 'الاختصاص',
    status: { pending: 'في انتظار الوثائق', submitted: 'الوثائق قاعدة تتراجع', verified: 'متثبّت منو', rejected: 'الطلب ما تقبلش' },
    text: {
      pending: 'باش نتثبّتو منك، حطّ الوثائق هذي وابعثهم. بروفايلك ما يتنشرش قبل.',
      submitted: 'وصلتنا الوثائق متاعك. كي ناخذو قرار، تلقاه هوني. في الوقت هذا ما تنجّمش تبدّل الوثائق ولا الاسم.',
      verified: 'تثبّتنا من الوثائق متاعك وفسخناهم من عندنا.',
      rejected: 'فسخنا الوثائق اللي بعثتهم. صلّح المشكل، حطّ الوثائق من جديد وعاود ابعث.',
    },
    reason: 'السبب:', formats: 'PDF، JPEG ولا PNG، أقلّ من 10 ميغا. حتى لـ 3 ملفات لكل وثيقة. الوثائق يشوفوهم كان المسؤولين متاع Afiya، ويتفسخو كي ناخذو القرار.',
    add: 'زيد ملف', remove: 'نحّي', uploading: 'قاعد يطلع', submit: 'ابعث الوثائق', submitHint: 'لازم ملف على الأقل لكل وثيقة.', loading: 'لحظة…',
    errors: {
      type: 'الملف لازم يكون PDF، JPEG ولا PNG.', size: 'الملف لازم يكون أقلّ من 10 ميغا.', upload: 'الملف ما طلعش. ثبّت الكونكسيون وعاود.',
      invalid: 'الملف هذا ما يتحلّش. نحّيه وحطّ واحد آخر:', load: 'ما نجّمناش نجيبو الوثائق متاعك. حلّ الصفحة من جديد.', generic: 'صار مشكل. عاود جرّب.',
    },
  },
  fr: {
    title: 'Vérification de mon profil', specialty: 'Spécialité',
    status: { pending: 'En attente de vos documents', submitted: 'Documents en cours d’examen', verified: 'Vérifié', rejected: 'Demande refusée' },
    text: {
      pending: 'Pour être vérifié, ajoutez ces documents puis envoyez-les. Votre profil ne sera pas publié avant.',
      submitted: 'Nous avons reçu vos documents. La décision s’affichera ici. En attendant, vous ne pouvez changer ni les documents ni votre nom.',
      verified: 'Vos documents ont été examinés, puis supprimés de nos serveurs.',
      rejected: 'Les documents envoyés ont été supprimés. Corrigez le problème, ajoutez de nouveau vos documents et renvoyez-les.',
    },
    reason: 'Motif :', formats: 'PDF, JPEG ou PNG, moins de 10 Mo. Jusqu’à 3 fichiers par document. Seuls les administrateurs d’Afiya les voient, et ils sont supprimés dès la décision.',
    add: 'Ajouter un fichier', remove: 'Retirer', uploading: 'Envoi en cours', submit: 'Envoyer mes documents', submitHint: 'Il faut au moins un fichier par document.', loading: 'Un instant…',
    errors: {
      type: 'Le fichier doit être un PDF, un JPEG ou un PNG.', size: 'Le fichier doit faire moins de 10 Mo.', upload: 'Le fichier n’a pas pu être envoyé. Vérifiez votre connexion et réessayez.',
      invalid: 'Ce fichier est illisible. Retirez-le et ajoutez-en un autre :', load: 'Impossible de charger vos documents. Rechargez la page.', generic: 'Un problème est survenu. Réessayez.',
    },
  },
};

type Status = keyof typeof copy.fr.status;
type ErrorKind = keyof typeof copy.fr.errors;
type Props = { language: Language; uid: string; professional: ProfessionalProfile; onChanged: (profile: Profile) => void };

export function VerificationCard({ language, uid, professional, onChanged }: Props) {
  const t = copy[language];
  const status = (professional.verificationStatus ?? 'pending') as Status;
  const open = status === 'pending' || status === 'rejected';
  const kinds = requiredDocuments[professional.specialty ?? -1] ?? [];
  const [names, setNames] = useState<string[] | null>(null);
  const [progress, setProgress] = useState<{ kind: DocumentKind; percent: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ kind: ErrorKind; files?: string[] } | null>(null);

  const load = useCallback(async () => {
    const result = await apiFetch<{ documents: { name: string }[] }>('/professional/verification');
    setNames(result.documents.map(document => document.name));
  }, []);

  useEffect(() => {
    if (open) load().catch(() => setError({ kind: 'load' }));
  }, [load, open]);

  const specialtyName = professional.specialty != null ? services[language][professional.specialty] : null;
  const subName = reeducationTypes.find(type => type.id === professional.subSpecialty)?.[language];
  const working = busy || !!progress;
  const filesOf = (kind: DocumentKind) => (names ?? []).filter(name => name.startsWith(`${kind}-`));

  async function upload(kind: DocumentKind, event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = ''; // so the same file can be picked again after an error
    if (!file) return;
    if (!TYPES.includes(file.type)) { setError({ kind: 'type' }); return; }
    if (file.size >= MAX_BYTES) { setError({ kind: 'size' }); return; }
    const slot = [1, 2, 3].find(number => !names?.includes(`${kind}-${number}`));
    if (!slot) return;
    setError(null);
    setProgress({ kind, percent: 0 });
    try {
      // Loaded only here: the Storage SDK is not needed by anyone else.
      const [{ storage }, { ref, uploadBytesResumable }] = await Promise.all([import('../lib/storage'), import('firebase/storage')]);
      const task = uploadBytesResumable(ref(storage, `verification/${uid}/${kind}-${slot}`), file, { contentType: file.type });
      task.on('state_changed', snapshot => setProgress({ kind, percent: Math.round(100 * snapshot.bytesTransferred / snapshot.totalBytes) }));
      await task;
      await load();
    } catch { setError({ kind: 'upload' }); }
    finally { setProgress(null); }
  }

  async function remove(name: string) {
    setError(null);
    setBusy(true);
    try {
      await apiFetch(`/professional/verification/documents/${name}`, { method: 'DELETE' });
      await load();
    } catch { setError({ kind: 'generic' }); }
    finally { setBusy(false); }
  }

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      onChanged((await apiFetch<{ profile: Profile }>('/professional/verification/submit', { method: 'POST' })).profile);
    } catch (err) {
      const invalid = err instanceof ApiError && err.body.error === 'invalid_documents';
      setError(invalid ? { kind: 'invalid', files: err.body.documents as string[] } : { kind: 'generic' });
    } finally { setBusy(false); }
  }

  const Icon = status === 'verified' ? BadgeCheck : status === 'rejected' ? XCircle : Clock;

  return (
    <section className="account-card" data-testid="verification">
      <h2>{t.title}</h2>
      <p className={`account-status ${status === 'verified' ? 'ok' : status === 'rejected' ? 'refused' : 'pending'}`} data-testid="verification-status">
        <Icon aria-hidden="true" />{t.status[status]}
      </p>
      {status === 'rejected' && professional.rejectionReason && (
        <p className="verification-reason"><strong>{t.reason}</strong> <bdi>{professional.rejectionReason}</bdi></p>
      )}
      <p>{t.text[status]}</p>
      {specialtyName && <dl className="account-details"><dt>{t.specialty}</dt><dd>{specialtyName}{subName ? ` — ${subName}` : ''}</dd></dl>}

      {open && (names ? (
        <>
          <ul className="verification-documents">
            {kinds.map(kind => (
              <li key={kind}>
                <strong>{documentNames[language][kind]}</strong>
                {filesOf(kind).map(name => (
                  <div key={name} className="verification-file">
                    <FileText aria-hidden="true" /><span>{documentLabel(name, language)}</span>
                    <button type="button" onClick={() => remove(name)} disabled={working} aria-label={`${t.remove} ${documentLabel(name, language)}`} data-testid={`button-remove-${name}`}><Trash2 aria-hidden="true" />{t.remove}</button>
                  </div>
                ))}
                {progress?.kind === kind ? (
                  <div className="verification-progress" role="status">
                    <progress max={100} value={progress.percent} /><span>{t.uploading} <bdi dir="ltr">{progress.percent}%</bdi></span>
                  </div>
                ) : filesOf(kind).length < MAX_FILES && (
                  <label className={`btn btn-quiet verification-add${working ? ' disabled' : ''}`}>
                    <Upload aria-hidden="true" />{t.add}
                    <input type="file" accept={TYPES.join(',')} disabled={working} onChange={event => upload(kind, event)} aria-label={`${t.add} : ${documentNames[language][kind]}`} data-testid={`input-file-${kind}`} />
                  </label>
                )}
              </li>
            ))}
          </ul>
          <p className="verification-hint">{t.formats}</p>
        </>
      ) : !error && <p>{t.loading}</p>)}
      {error && <p className="account-error" role="alert">{t.errors[error.kind]}{error.files && ` ${error.files.map(name => documentLabel(name, language)).join(', ')}`}</p>}
      {open && names && (
        <div className="account-actions">
          <button type="button" className="btn btn-primary" onClick={submit} disabled={working || !kinds.length || kinds.some(kind => !filesOf(kind).length)} data-testid="button-submit-verification">{t.submit}</button>
          {kinds.some(kind => !filesOf(kind).length) && <span className="verification-hint">{t.submitHint}</span>}
        </div>
      )}
    </section>
  );
}
