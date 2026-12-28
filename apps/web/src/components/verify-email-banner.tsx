import { useState } from 'react';
import { FirebaseError } from 'firebase/app';
import type { User } from 'firebase/auth';
import { MailCheck } from 'lucide-react';

import { sendVerification } from '../lib/auth';
import type { Language } from '../lib/catalog';

const copy = {
  ar: {
    title: 'ثبّت الإيميل متاعك',
    before: 'حلّ الرابط اللي يوصلك على ', after: ' باش نتأكّدو إلّي الإيميل متاعك. ما وصلك شي؟ شوف في السبام، ولا اطلب رابط جديد.',
    resend: 'ابعثلي رابط جديد', sent: 'بعثنالك رابط جديد.',
    tooMany: 'برشا محاولات. عاود بعد شوية.', error: 'ما نجّمناش نبعثو الرابط. عاود جرّب.',
  },
  fr: {
    title: 'Confirmez votre adresse e-mail',
    before: 'Ouvrez le lien reçu sur ', after: ' pour confirmer que cette adresse est bien la vôtre. Rien reçu ? Regardez dans vos spams ou demandez un nouveau lien.',
    resend: 'Renvoyer le lien', sent: 'Un nouveau lien vient de vous être envoyé.',
    tooMany: 'Trop de tentatives. Réessayez dans quelques minutes.', error: 'Impossible d’envoyer le lien. Réessayez.',
  },
};

export function VerifyEmailBanner({ language, user }: { language: Language; user: User }) {
  const t = copy[language];
  const [status, setStatus] = useState<'idle' | 'busy' | 'sent' | 'tooMany' | 'error'>('idle');

  async function resend() {
    setStatus('busy');
    try {
      await sendVerification(user, language);
      setStatus('sent');
    } catch (err) {
      setStatus(err instanceof FirebaseError && err.code === 'auth/too-many-requests' ? 'tooMany' : 'error');
    }
  }

  return (
    <section className="account-verify" data-testid="banner-verify-email">
      <MailCheck aria-hidden="true" />
      <div>
        <h2>{t.title}</h2>
        <p>{t.before}<bdi dir="ltr">{user.email}</bdi>{t.after}</p>
        {status === 'sent' && <p className="account-success" role="status">{t.sent}</p>}
        {(status === 'tooMany' || status === 'error') && <p className="account-error" role="alert">{t[status]}</p>}
        <button type="button" className="btn btn-quiet" onClick={resend} disabled={status === 'busy' || status === 'sent'} data-testid="button-resend-verification">{t.resend}</button>
      </div>
    </section>
  );
}
