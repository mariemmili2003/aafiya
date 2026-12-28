import { type FormEvent, useEffect, useId, useState } from 'react';

import { ApiError, apiFetch } from '../lib/api';
import type { Language } from '../lib/catalog';

const copy = {
  ar: {
    title: 'اشتراك المهنيين', on: 'الاشتراك مفعّل: يظهرو في البحث كان المهنيين اللي خلّصو.', off: 'الاشتراك موقّف: النشر مجاني لكل المهنيين اللي ثبّتنا منهم.',
    notConfigured: 'مفاتيح Flouci مازالت ما تحطّتش. شوف README، «Payments».', month: 'سوم الشهر (بالدينار)', year: 'سوم العام (بالدينار)',
    hint: 'كي تفعّلو، المهنيين المنشورين توّا يقعدو 30 يوم بلاش. السوم الجديد يمشي على الخلاصات الجايين كان.',
    save: 'سجّل الأسوام', turnOn: 'فعّل الاشتراك', turnOff: 'وقّف الاشتراك', invalid: 'حطّ زوز أسوام بين 1 و 10000 دينار.', error: 'ما تسجّلش. عاود جرّب.', saved: 'تسجّل.',
  },
  fr: {
    title: 'Abonnement des professionnels', on: 'L’abonnement est activé : seuls les professionnels qui ont payé apparaissent dans la recherche.', off: 'L’abonnement est désactivé : la publication est gratuite pour tous les professionnels vérifiés.',
    notConfigured: 'Les clés Flouci ne sont pas encore installées. Voir le README, « Payments ».', month: 'Prix d’un mois (en dinars)', year: 'Prix d’un an (en dinars)',
    hint: 'À l’activation, les professionnels déjà publiés gardent 30 jours gratuits. Un nouveau prix ne concerne que les prochains paiements.',
    save: 'Enregistrer les prix', turnOn: 'Activer l’abonnement', turnOff: 'Désactiver l’abonnement', invalid: 'Indiquez deux prix entre 1 et 10 000 dinars.', error: 'Rien n’a été enregistré. Réessayez.', saved: 'Enregistré.',
  },
};

type Settings = { required: boolean; monthPrice: number | null; yearPrice: number | null; configured: boolean };
const toText = (millimes: number | null) => millimes === null ? '' : String(millimes / 1000);
/** "30,5" → 30500 millimes */
const toMillimes = (value: string) => Math.round(Number(value.trim().replace(',', '.')) * 1000);

/** Admin page: prices and on/off switch of the subscription. */
export function AdminPayments({ language }: { language: Language }) {
  const t = copy[language];
  const id = useId();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<'invalid' | 'error' | 'saved' | null>(null);

  const show = (loaded: Settings) => { setSettings(loaded); setMonth(toText(loaded.monthPrice)); setYear(toText(loaded.yearPrice)); };
  useEffect(() => { apiFetch<Settings>('/admin/payments').then(show).catch(() => setNotice('error')); }, []);

  async function save(required: boolean) {
    setNotice(null);
    setBusy(true);
    try {
      show(await apiFetch<Settings>('/admin/payments', { method: 'PUT', body: JSON.stringify({ required, monthPrice: toMillimes(month), yearPrice: toMillimes(year) }) }));
      setNotice('saved');
    } catch (err) { setNotice(err instanceof ApiError && err.status === 400 ? 'invalid' : 'error'); }
    finally { setBusy(false); }
  }

  return (
    <>
      <h2 className="admin-section">{t.title}</h2>
      <section className="account-card admin-request" data-testid="payment-setting">
        {settings && (
          <form className="auth-form" onSubmit={(event: FormEvent) => { event.preventDefault(); save(settings.required); }} noValidate>
            <p>{settings.required ? t.on : t.off}</p>
            {!settings.configured && <p className="account-error">{t.notConfigured}</p>}
            <label className="auth-field" htmlFor={`${id}-month`}><span>{t.month}</span>
              <input id={`${id}-month`} inputMode="decimal" dir="ltr" value={month} onChange={event => setMonth(event.target.value)} data-testid="input-month-price" /></label>
            <label className="auth-field" htmlFor={`${id}-year`}><span>{t.year}</span>
              <input id={`${id}-year`} inputMode="decimal" dir="ltr" value={year} onChange={event => setYear(event.target.value)} data-testid="input-year-price" /></label>
            {!settings.required && <p className="verification-hint">{t.hint}</p>}
            <div className="account-actions">
              <button type="submit" className="btn btn-quiet" disabled={busy} data-testid="button-save-prices">{t.save}</button>
              <button type="button" className={`btn ${settings.required ? 'btn-quiet' : 'btn-primary'}`} disabled={busy || (!settings.required && !settings.configured)} onClick={() => save(!settings.required)} data-testid="button-toggle-payments">{settings.required ? t.turnOff : t.turnOn}</button>
            </div>
          </form>
        )}
        {notice && <p className={notice === 'saved' ? 'account-success' : 'account-error'} role={notice === 'saved' ? 'status' : 'alert'}>{t[notice]}</p>}
      </section>
    </>
  );
}
