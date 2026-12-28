import { useState } from 'react';
import { CheckCircle2, Clock3 } from 'lucide-react';

import { ApiError, apiFetch } from '../lib/api';
import type { Language } from '../lib/catalog';

type Plan = 'month' | 'year';
type Payment = { id: string; plan: Plan; amount: number; status: 'created' | 'paid' | 'failed'; createdAt: string };
/** Answer of GET /api/professional/payments. Amounts in millimes. */
export type Billing = { required: boolean; monthPrice: number | null; yearPrice: number | null; paidUntil: string | null; payments: Payment[] };

const copy = {
  ar: {
    title: 'الاشتراك', active: 'اشتراكك يخدم حتى', inactive: 'ما عندكش اشتراك',
    why: 'الاشتراك يخلّي بروفايلك يظهر في البحث. الحساب مجاني، والعايلات ما يخلّصو شي.',
    verifyFirst: 'تنجّم تخلّص كان بعد ما نتثبّتو من الوثائق متاعك.',
    plans: { month: 'شهر', year: 'عام' }, pay: 'خلّص', noRenewal: 'ما فمّاش تجديد أوتوماتيكي: إنتي تخلّص كي تحبّ، والوقت الجديد يتزاد على اللي باقي. الخلاص يتعمل عند Flouci، بالكارطة ولا بتطبيق Flouci. Afiya ما تشوفش نومرو الكارطة.',
    waiting: 'خلاصك مازال ما تأكّدش. كان خلّصت، استنّى دقيقة وعاود ثبّت. ما تخلّصش مرّة أخرى.', check: 'ثبّت من جديد',
    failed: 'آخر خلاص ما تعدّاش.', history: 'الخلاصات متاعي',
    status: { created: 'ما كملش', paid: 'مخلّص', failed: 'ما تعدّاش' },
    error: 'ما نجّمناش نحلّو صفحة الخلاص. عاود جرّب بعد شوية.', tooMany: 'جرّبت برشا مرّات اليوم. عاود غدوة.', loadError: 'ما نجّمناش نجيبو معلومات الاشتراك. حلّ الصفحة من جديد.',
  },
  fr: {
    title: 'Abonnement', active: 'Abonnement actif jusqu’au', inactive: 'Pas d’abonnement actif',
    why: 'L’abonnement permet à votre profil d’apparaître dans la recherche. Le compte est gratuit et les familles ne paient rien.',
    verifyFirst: 'Vous pourrez payer une fois vos documents vérifiés.',
    plans: { month: '1 mois', year: '1 an' }, pay: 'Payer', noRenewal: 'Pas de renouvellement automatique : vous payez quand vous le souhaitez, et la nouvelle durée s’ajoute au temps restant. Le paiement se fait chez Flouci, par carte ou avec l’application Flouci. Afiya ne voit jamais votre numéro de carte.',
    waiting: 'Votre paiement n’est pas encore confirmé. Si vous avez payé, attendez une minute puis vérifiez. Ne payez pas une deuxième fois.', check: 'Vérifier à nouveau',
    failed: 'Le dernier paiement n’a pas abouti.', history: 'Mes paiements',
    status: { created: 'Non terminé', paid: 'Payé', failed: 'Échoué' },
    error: 'Impossible d’ouvrir la page de paiement. Réessayez dans un moment.', tooMany: 'Trop d’essais aujourd’hui. Réessayez demain.', loadError: 'Impossible de charger votre abonnement. Rechargez la page.',
  },
};

const locale = (language: Language) => language === 'ar' ? 'ar-TN' : 'fr-TN';
const day = (iso: string, language: Language) => new Date(iso).toLocaleDateString(locale(language), { dateStyle: 'long' });
const dinars = (millimes: number, language: Language) =>
  `${(millimes / 1000).toLocaleString('fr-TN', { minimumFractionDigits: millimes % 1000 ? 3 : 0 })} ${language === 'ar' ? 'د.ت' : 'DT'}`;
/** A payment page stays open for 20 minutes; after that an unfinished payment is just abandoned. */
const WAITING_MS = 30 * 60 * 1000;

type Props = { language: Language; billing: Billing | null; failed: boolean; canPay: boolean; onRefresh: () => Promise<void> };

/** The professional pays to be listed in the search. Shown only while an admin keeps the subscription on. */
export function SubscriptionCard({ language, billing, failed, canPay, onRefresh }: Props) {
  const t = copy[language];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'error' | 'tooMany' | null>(null);

  if (failed) return <section className="account-card account-profile"><h2>{t.title}</h2><p className="account-error" role="alert">{t.loadError}</p></section>;
  if (!billing || (!billing.required && !billing.payments.length)) return null;
  const last = billing.payments[0];
  const waiting = last?.status === 'created' && Date.now() - Date.parse(last.createdAt) < WAITING_MS;

  async function pay(plan: Plan) {
    setError(null);
    setBusy(true);
    try {
      window.location.assign((await apiFetch<{ link: string }>('/professional/payments', { method: 'POST', body: JSON.stringify({ plan }) })).link);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 429 ? 'tooMany' : 'error');
      setBusy(false);
    }
  }
  async function check() {
    setBusy(true);
    await onRefresh();
    setBusy(false);
  }

  const Icon = billing.paidUntil ? CheckCircle2 : Clock3;
  return (
    <section className="account-card account-profile" data-testid="subscription">
      <h2>{t.title}</h2>
      {billing.required && (
        <>
          <p className={`account-status ${billing.paidUntil ? 'ok' : 'pending'}`} data-testid="subscription-status">
            <Icon aria-hidden="true" />{billing.paidUntil ? `${t.active} ${day(billing.paidUntil, language)}` : t.inactive}
          </p>
          <p>{t.why}</p>
          {waiting && (
            <div role="status" data-testid="subscription-waiting">
              <p className="account-success">{t.waiting}</p>
              <div className="account-actions"><button type="button" className="btn btn-quiet" disabled={busy} onClick={check} data-testid="button-check-payment">{t.check}</button></div>
            </div>
          )}
          {last?.status === 'failed' && <p className="account-error" role="status">{t.failed}</p>}
          {!canPay && <p>{t.verifyFirst}</p>}
          <div className="account-actions">
            {(['month', 'year'] as const).map(plan => {
              const price = plan === 'month' ? billing.monthPrice : billing.yearPrice;
              if (!price) return null;
              const label = <>{t.plans[plan]} · <bdi>{dinars(price, language)}</bdi></>;
              return canPay
                ? <button key={plan} type="button" className={`btn ${plan === 'month' ? 'btn-quiet' : 'btn-primary'}`} disabled={busy} onClick={() => pay(plan)} data-testid={`button-pay-${plan}`}>{t.pay} {label}</button>
                : <span key={plan} className="account-status pending">{label}</span>;
            })}
          </div>
          {error && <p className="account-error" role="alert">{t[error]}</p>}
          <p className="verification-hint subscription-hint">{t.noRenewal}</p>
        </>
      )}
      {!!billing.payments.length && (
        <details className="subscription-history">
          <summary>{t.history}</summary>
          <ul>
            {billing.payments.map(payment => (
              <li key={payment.id}>{day(payment.createdAt, language)} · {t.plans[payment.plan]} · <bdi>{dinars(payment.amount, language)}</bdi> · {t.status[payment.status]}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
