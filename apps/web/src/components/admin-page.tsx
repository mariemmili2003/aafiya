import { type FormEvent, useCallback, useEffect, useId, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';

import { ApiError, apiFetch, apiFetchFile } from '../lib/api';
import { useAuth } from '../lib/auth';
import { type Language, documentLabel, governorates, reeducationTypes, services } from '../lib/catalog';
import { AdminModeration } from './admin-moderation';
import { AdminPayments } from './admin-payments';
import './account-page.css';

const copy = {
  ar: {
    title: 'فضاء المسؤولين', verifications: 'التثبّت من المهنيين', back: 'رجوع لفضائي', loading: 'لحظة…', signedOut: 'لازمك تدخل بحساب مسؤول.', login: 'دخول',
    forbidden: 'الصفحة هذي للمسؤولين كان. كان عطاوك الصفة توّا، اخرج وعاود ادخل.', loadError: 'ما نجّمناش نجيبو الطلبات. حلّ الصفحة من جديد.',
    empty: 'ما فمّا حتى طلب يستنّى.', email: 'الإيميل', specialty: 'الاختصاص', governorate: 'الولاية', sent: 'تبعث في', documents: 'الوثائق',
    approve: 'اقبل', reject: 'ارفض', cancel: 'بطّل', reason: 'سبب الرفض (باش يشوفو المهني)', reasonRequired: 'أكتب السبب.',
    confirmApprove: 'ثبّتت من الاسم، الاختصاص والوثائق الكل؟ الوثائق باش تتفسخ وما تنجّمش ترجّع القرار من هوني.', yesApprove: 'إي، اقبل', yesReject: 'أكّد الرفض',
    documentError: 'ما نجّمناش نحلّو الوثيقة. عاود جرّب.', decisionError: 'القرار ما تسجّلش. عاود جرّب.', gone: 'الطلب هذا تعالج من قبل. حلّ الصفحة من جديد.', own: 'ما تنجّمش تقرّر على حسابك إنتي.',
    approved: 'تقبل:', rejected: 'ترفض:', notDeleted: 'القرار تسجّل، أما الوثائق ما تفسخوش. نحّيهم من Firebase Storage، في الدوسي:',
  },
  fr: {
    title: 'Espace administrateur', verifications: 'Vérification des professionnels', back: 'Retour à Mon espace', loading: 'Un instant…', signedOut: 'Connectez-vous avec un compte administrateur.', login: 'Se connecter',
    forbidden: 'Cette page est réservée aux administrateurs. Si vous venez de recevoir ce rôle, déconnectez-vous puis reconnectez-vous.', loadError: 'Impossible de charger les demandes. Rechargez la page.',
    empty: 'Aucune demande en attente.', email: 'E-mail', specialty: 'Spécialité', governorate: 'Gouvernorat', sent: 'Envoyée le', documents: 'Documents',
    approve: 'Approuver', reject: 'Refuser', cancel: 'Annuler', reason: 'Motif du refus (le professionnel le verra)', reasonRequired: 'Écrivez le motif.',
    confirmApprove: 'Avez-vous contrôlé le nom, la spécialité et tous les documents ? Les documents seront supprimés et la décision ne pourra pas être annulée ici.', yesApprove: 'Oui, approuver', yesReject: 'Confirmer le refus',
    documentError: 'Impossible d’ouvrir le document. Réessayez.', decisionError: 'La décision n’a pas été enregistrée. Réessayez.', gone: 'Cette demande a déjà été traitée. Rechargez la page.', own: 'Vous ne pouvez pas décider pour votre propre compte.',
    approved: 'Approuvé :', rejected: 'Refusé :', notDeleted: 'La décision est enregistrée, mais les documents n’ont pas été supprimés. Supprimez-les dans Firebase Storage, dossier :',
  },
};

type Verification = {
  uid: string; displayName: string; email: string | null; governorate: string | null;
  specialty: number; subSpecialty: string | null; documents: string[]; submittedAt: string;
};
type Decision = 'approve' | 'reject';
type Props = { language: Language; onLogin: () => void; onBack: () => void };

export function AdminPage({ language, onLogin, onBack }: Props) {
  const t = copy[language];
  const { user, loading } = useAuth();
  const [requests, setRequests] = useState<Verification[] | null>(null);
  const [failure, setFailure] = useState<'forbidden' | 'loadError' | null>(null);
  const [done, setDone] = useState<{ decision: Decision; name: string; leftover: string | null } | null>(null);

  const load = useCallback(async () => {
    try {
      setRequests((await apiFetch<{ verifications: Verification[] }>('/admin/verifications')).verifications);
      setFailure(null);
    } catch (err) {
      setFailure(err instanceof ApiError && err.status === 403 ? 'forbidden' : 'loadError');
    }
  }, []);

  useEffect(() => { if (user) load(); }, [user, load]);

  if (!loading && !user) {
    return (
      <div className="container account-page account-signed-out">
        <p>{t.signedOut}</p>
        <button type="button" className="btn btn-primary" onClick={onLogin}>{t.login}</button>
      </div>
    );
  }

  const Back = language === 'ar' ? ArrowRight : ArrowLeft;
  return (
    <div className="container account-page" data-testid="admin-page">
      <header className="account-head">
        <h1 className="display-title">{t.title}</h1>
        <button type="button" className="btn btn-quiet" onClick={onBack}><Back aria-hidden="true" />{t.back}</button>
      </header>
      {!failure && <h2 className="admin-section">{t.verifications}</h2>}
      {done && <p className="admin-done" role="status">{done.decision === 'approve' ? t.approved : t.rejected} <bdi>{done.name}</bdi></p>}
      {done?.leftover && <p className="account-warning" role="alert">{t.notDeleted} <bdi dir="ltr">verification/{done.leftover}</bdi></p>}
      {failure ? <p className="account-warning" role="alert">{t[failure]}</p>
        : !requests ? <p className="account-muted">{t.loading}</p>
        : !requests.length ? <p className="account-muted" data-testid="admin-empty">{t.empty}</p>
        : requests.map(request => (
          <RequestCard key={request.uid} language={language} request={request} onDecided={(decision, documentsDeleted) => {
            setDone({ decision, name: request.displayName, leftover: documentsDeleted ? null : request.uid });
            setRequests(current => current?.filter(other => other.uid !== request.uid) ?? null);
          }} />
        ))}
      {requests && !failure && <><AdminModeration language={language} /><AdminPayments language={language} /></>}
    </div>
  );
}

type CardProps = { language: Language; request: Verification; onDecided: (decision: Decision, documentsDeleted: boolean) => void };

function RequestCard({ language, request, onDecided }: CardProps) {
  const t = copy[language];
  const id = useId();
  const [choice, setChoice] = useState<Decision | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<'reasonRequired' | 'documentError' | 'decisionError' | 'gone' | 'own' | null>(null);
  const [busy, setBusy] = useState(false);
  const subName = reeducationTypes.find(type => type.id === request.subSpecialty)?.[language];

  async function openDocument(name: string) {
    setError(null);
    // Opened before the download: browsers block tabs that open later than the click.
    const tab = window.open('', '_blank');
    try {
      const url = URL.createObjectURL(await apiFetchFile(`/admin/verifications/${request.uid}/documents/${name}`));
      if (tab) tab.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      tab?.close();
      setError('documentError');
    }
  }

  async function decide(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!choice) return;
    if (choice === 'reject' && !reason.trim()) { setError('reasonRequired'); return; }
    setError(null);
    setBusy(true);
    try {
      const result = await apiFetch<{ documentsDeleted: boolean }>(`/admin/verifications/${request.uid}`, {
        method: 'POST',
        body: JSON.stringify({ decision: choice, ...(choice === 'reject' ? { reason: reason.trim() } : {}) }),
      });
      onDecided(choice, result.documentsDeleted);
    } catch (err) {
      setBusy(false);
      const status = err instanceof ApiError ? err.status : 0;
      setError(status === 409 ? 'gone' : status === 403 ? 'own' : 'decisionError');
    }
  }

  const start = (decision: Decision) => { setError(null); setChoice(decision); };

  return (
    <section className="account-card admin-request" data-testid={`request-${request.uid}`}>
      <h3><bdi>{request.displayName}</bdi></h3>
      <dl className="account-details">
        <dt>{t.specialty}</dt><dd>{services[language][request.specialty]}{subName ? ` — ${subName}` : ''}</dd>
        <dt>{t.governorate}</dt><dd>{governorates.find(g => g.id === request.governorate)?.[language]}</dd>
        <dt>{t.email}</dt><dd><bdi dir="ltr">{request.email}</bdi></dd>
        <dt>{t.sent}</dt><dd>{new Date(request.submittedAt).toLocaleDateString(language === 'ar' ? 'ar-TN' : 'fr-TN', { dateStyle: 'long' })}</dd>
        <dt>{t.documents}</dt>
        <dd className="admin-documents">
          {request.documents.map(name => (
            <button key={name} type="button" className="auth-link" onClick={() => openDocument(name)} data-testid={`button-open-${name}`}><ExternalLink aria-hidden="true" />{documentLabel(name, language)}</button>
          ))}
        </dd>
      </dl>
      {choice ? (
        <form className="auth-form admin-decision" onSubmit={decide} noValidate>
          {choice === 'approve' ? <p>{t.confirmApprove}</p> : (
            <label className="auth-field" htmlFor={`${id}-reason`}><span>{t.reason}</span>
              <textarea id={`${id}-reason`} value={reason} onChange={e => setReason(e.target.value)} rows={3} maxLength={500} autoFocus data-testid="input-reason" />
            </label>
          )}
          <div className="account-actions">
            <button type="submit" className={`btn ${choice === 'approve' ? 'btn-primary' : 'account-delete-confirm'}`} disabled={busy} data-testid="button-confirm-decision">{choice === 'approve' ? t.yesApprove : t.yesReject}</button>
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => { setChoice(null); setError(null); }}>{t.cancel}</button>
          </div>
        </form>
      ) : (
        <div className="account-actions">
          <button type="button" className="btn btn-primary" onClick={() => start('approve')} data-testid="button-approve">{t.approve}</button>
          <button type="button" className="btn account-delete" onClick={() => start('reject')} data-testid="button-reject">{t.reject}</button>
        </div>
      )}
      {error && <p className="account-error" role="alert">{t[error]}</p>}
    </section>
  );
}
