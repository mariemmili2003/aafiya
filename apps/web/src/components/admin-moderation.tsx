import { type FormEvent, useCallback, useEffect, useId, useState } from 'react';

import { ApiError, apiFetch } from '../lib/api';
import { type Language, type ReportReason, reportReasons } from '../lib/catalog';

const copy = {
  ar: {
    search: 'البحث للعموم', searchOn: 'البحث محلول: العايلات يلقاو المهنيين المنشورين.', searchOff: 'البحث مسكّر: ما يظهر حتى مهني، وصفحات البروفايل مسكّرين زادة.',
    turnOn: 'حلّ البحث', turnOff: 'سكّر البحث', searchHint: 'قبل ما تحلّو أوّل مرّة، ثبّت في Firebase إلّي الـ indexes الكل حاضرين (Enabled).',
    reports: 'التبليغات', noReports: 'ما فمّا حتى تبليغ يستنّى.', reason: 'المشكل', details: 'التفاصيل', sent: 'تبعث في', view: 'شوف البروفايل',
    dismiss: 'سكّر التبليغ', unpublish: 'نحّي البروفايل', unpublishReason: 'السبب (باش يشوفو المهني)', confirm: 'أكّد', cancel: 'بطّل', reasonRequired: 'أكتب السبب.',
    removed: 'بروفايلات منحّية', republish: 'رجّعو', loadError: 'ما نجّمناش نجيبو التبليغات. حلّ الصفحة من جديد.', error: 'ما تسجّلش. عاود جرّب.', gone: 'هذا تعالج من قبل. حلّ الصفحة من جديد.', own: 'ما تنجّمش تقرّر على حسابك إنتي.',
  },
  fr: {
    search: 'Recherche publique', searchOn: 'La recherche est ouverte : les familles trouvent les professionnels publiés.', searchOff: 'La recherche est fermée : aucun professionnel n’apparaît, et les pages de profil sont fermées aussi.',
    turnOn: 'Ouvrir la recherche', turnOff: 'Fermer la recherche', searchHint: 'Avant la première ouverture, vérifiez dans Firebase que tous les index sont prêts (Enabled).',
    reports: 'Signalements', noReports: 'Aucun signalement en attente.', reason: 'Problème', details: 'Détails', sent: 'Envoyé le', view: 'Voir le profil',
    dismiss: 'Classer sans suite', unpublish: 'Retirer le profil', unpublishReason: 'Motif (le professionnel le verra)', confirm: 'Confirmer', cancel: 'Annuler', reasonRequired: 'Écrivez le motif.',
    removed: 'Profils retirés', republish: 'Remettre en ligne', loadError: 'Impossible de charger les signalements. Rechargez la page.', error: 'Rien n’a été enregistré. Réessayez.', gone: 'Déjà traité. Rechargez la page.', own: 'Vous ne pouvez pas décider pour votre propre compte.',
  },
};

type Report = { id: string; providerUid: string; displayName: string | null; reason: ReportReason; details: string | null; createdAt: string };
type Moderation = { reports: Report[]; unpublished: { uid: string; displayName: string; reason: string }[] };
type ActionError = 'error' | 'gone' | 'own';

const post = (path: string, body: Record<string, unknown> = {}) => apiFetch(path, { method: 'POST', body: JSON.stringify(body) });
const errorOf = (err: unknown): ActionError => {
  const status = err instanceof ApiError ? err.status : 0;
  return status === 409 ? 'gone' : status === 403 ? 'own' : 'error';
};

/** Admin page: the search switch, the reports and the profiles taken down (issues #20, #22). */
export function AdminModeration({ language }: { language: Language }) {
  const t = copy[language];
  const [search, setSearch] = useState<boolean | null>(null);
  const [moderation, setModeration] = useState<Moderation | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState<{ on: string; kind: ActionError } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [settings, loaded] = await Promise.all([apiFetch<{ search: boolean }>('/admin/settings'), apiFetch<Moderation>('/admin/reports')]);
      setSearch(settings.search);
      setModeration(loaded);
    } catch { setLoadFailed(true); }
  }, []);
  useEffect(() => { load(); }, [load]);

  /** Runs an action, then shows the new state. `on` is where an error is shown. */
  async function run(on: string, action: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await action();
      await load();
    } catch (err) { setError({ on, kind: errorOf(err) }); }
    finally { setBusy(false); }
  }
  const errorOn = (on: string) => error?.on === on && <p className="account-error" role="alert">{t[error.kind]}</p>;

  if (loadFailed) return <p className="account-warning" role="alert">{t.loadError}</p>;
  if (search === null || !moderation) return null;
  return (
    <>
      <h2 className="admin-section">{t.reports}</h2>
      {!moderation.reports.length && <p className="account-muted" data-testid="reports-empty">{t.noReports}</p>}
      {moderation.reports.map(report => (
        <section key={report.id} className="account-card admin-request" data-testid={`report-${report.providerUid}`}>
          <h3><bdi>{report.displayName}</bdi></h3>
          <dl className="account-details">
            <dt>{t.reason}</dt><dd>{reportReasons[language][report.reason]}</dd>
            {report.details && <><dt>{t.details}</dt><dd className="pro-bio" dir="auto">{report.details}</dd></>}
            <dt>{t.sent}</dt><dd>{new Date(report.createdAt).toLocaleDateString(language === 'ar' ? 'ar-TN' : 'fr-TN', { dateStyle: 'long' })}</dd>
          </dl>
          <ReportActions
            language={language}
            report={report}
            busy={busy}
            onDismiss={() => run(report.id, () => post(`/admin/reports/${encodeURIComponent(report.id)}/dismiss`))}
            onUnpublish={reason => run(report.id, () => post(`/admin/providers/${report.providerUid}`, { action: 'unpublish', reason }))}
          />
          {errorOn(report.id)}
        </section>
      ))}

      {!!moderation.unpublished.length && <h2 className="admin-section">{t.removed}</h2>}
      {moderation.unpublished.map(profile => (
        <section key={profile.uid} className="account-card admin-request" data-testid={`unpublished-${profile.uid}`}>
          <h3><bdi>{profile.displayName}</bdi></h3>
          <p dir="auto">{profile.reason}</p>
          <div className="account-actions">
            <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => run(profile.uid, () => post(`/admin/providers/${profile.uid}`, { action: 'republish' }))} data-testid="button-republish">{t.republish}</button>
          </div>
          {errorOn(profile.uid)}
        </section>
      ))}

      <h2 className="admin-section">{t.search}</h2>
      <section className="account-card admin-request" data-testid="search-setting">
        <p>{search ? t.searchOn : t.searchOff}</p>
        {!search && <p className="verification-hint">{t.searchHint}</p>}
        <div className="account-actions">
          <button type="button" className={`btn ${search ? 'btn-quiet' : 'btn-primary'}`} disabled={busy} onClick={() => run('search', () => apiFetch('/admin/settings', { method: 'PUT', body: JSON.stringify({ search: !search }) }))} data-testid="button-toggle-search">{search ? t.turnOff : t.turnOn}</button>
        </div>
        {errorOn('search')}
      </section>
    </>
  );
}

type ActionsProps = { language: Language; report: Report; busy: boolean; onDismiss: () => void; onUnpublish: (reason: string) => void };

function ReportActions({ language, report, busy, onDismiss, onUnpublish }: ActionsProps) {
  const t = copy[language];
  const id = useId();
  const [removing, setRemoving] = useState(false);
  const [reason, setReason] = useState('');
  const [missing, setMissing] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMissing(!reason.trim());
    if (reason.trim()) onUnpublish(reason.trim());
  }

  if (removing) {
    return (
      <form className="auth-form admin-decision" onSubmit={submit} noValidate>
        <label className="auth-field" htmlFor={id}><span>{t.unpublishReason}</span>
          <textarea id={id} value={reason} onChange={e => setReason(e.target.value)} rows={3} maxLength={500} autoFocus data-testid="input-unpublish-reason" />
        </label>
        {missing && <p className="account-error" role="alert">{t.reasonRequired}</p>}
        <div className="account-actions">
          <button type="submit" className="btn account-delete-confirm" disabled={busy} data-testid="button-confirm-unpublish">{t.confirm}</button>
          <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => setRemoving(false)}>{t.cancel}</button>
        </div>
      </form>
    );
  }
  return (
    <div className="account-actions">
      <a className="btn btn-quiet" href={`/pro/${report.providerUid}`} target="_blank" rel="noreferrer">{t.view}</a>
      <button type="button" className="btn btn-quiet" disabled={busy} onClick={onDismiss} data-testid="button-dismiss-report">{t.dismiss}</button>
      <button type="button" className="btn account-delete" disabled={busy} onClick={() => setRemoving(true)} data-testid="button-unpublish">{t.unpublish}</button>
    </div>
  );
}
