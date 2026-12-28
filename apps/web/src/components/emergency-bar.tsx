import { Phone } from 'lucide-react';

type Language = 'ar' | 'fr';

// Tunisia's national emergency numbers. Afiya is not an emergency service, so
// the page points people straight to these before anything else.
const numbers = [
  { tel: '190', ar: 'الإسعاف (SAMU)', fr: 'SAMU' },
  { tel: '198', ar: 'الحماية المدنية', fr: 'Protection civile' },
  { tel: '197', ar: 'الشرطة', fr: 'Police' },
] as const;

const copy = {
  ar: { label: 'في حالة استعجالية، كلّم مباشرة:', aria: 'أرقام الطوارئ في تونس', call: 'كلّم' },
  fr: { label: 'En cas d’urgence, appelez directement :', aria: 'Numéros d’urgence en Tunisie', call: 'Appeler' },
};

export function EmergencyBar({ language }: { language: Language }) {
  const t = copy[language];
  return (
    <aside className="emergency-bar" aria-label={t.aria}>
      <div className="container emergency-inner">
        <span className="emergency-label"><Phone aria-hidden="true" />{t.label}</span>
        <ul className="emergency-list">
          {numbers.map(number => (
            <li key={number.tel}>
              <a href={`tel:${number.tel}`} aria-label={`${t.call} ${number[language]} ${number.tel}`} data-testid={`link-emergency-${number.tel}`}>
                <span>{number[language]}</span>
                <b dir="ltr">{number.tel}</b>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
