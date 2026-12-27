import type { MouseEvent } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, MapPin } from 'lucide-react';

import type { Language } from '../lib/catalog';
import { type ProviderSummary, governorateLabel, specialtyLabel } from '../lib/providers';
import './provider.css';

const copy = {
  ar: {
    title: (what: string, where: string) => `${what}${where ? ` في ${where}` : ''}`,
    verified: 'وثائقو متثبّت منهم', open: 'شوف البروفايل', more: 'زيد ورّيني', loading: 'لحظة…', moreError: 'ما نجّمناش نجيبو البقيّة. عاود جرّب.',
  },
  fr: {
    title: (what: string, where: string) => `${what}${where ? ` à ${where}` : ''}`,
    verified: 'Documents vérifiés', open: 'Voir le profil', more: 'Afficher plus', loading: 'Un instant…', moreError: 'Impossible de charger la suite. Réessayez.',
  },
};

type Props = {
  language: Language; what: string; where: string; providers: ProviderSummary[];
  hasMore: boolean; loadingMore: boolean; moreFailed: boolean; onMore: () => void;
  linkTo: (path: string) => { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void };
};

/** Search results, under the hero form. */
export function ProviderResults({ language, what, where, providers, hasMore, loadingMore, moreFailed, onMore, linkTo }: Props) {
  const t = copy[language];
  const Arrow = language === 'ar' ? ArrowLeft : ArrowRight;
  return (
    <section id="resultats" className="container provider-results" aria-labelledby="resultats-title" data-testid="provider-results">
      <h2 id="resultats-title" className="display-title" tabIndex={-1}>{t.title(what, where)}</h2>
      <ul className="provider-grid">
        {providers.map(provider => (
          <li key={provider.id} className="provider-card" data-testid={`provider-${provider.id}`}>
            <h3><bdi>{provider.displayName}</bdi></h3>
            <p className="provider-specialty">{specialtyLabel(provider, language)}</p>
            <p className="provider-place"><MapPin aria-hidden="true" /><span>{governorateLabel(provider.governorate, language)} · <bdi>{provider.area}</bdi></span></p>
            <p className="provider-excerpt" dir="auto">{provider.bio}</p>
            <p className="provider-verified"><BadgeCheck aria-hidden="true" />{t.verified}</p>
            <a className="btn btn-quiet" {...linkTo(`/pro/${provider.id}`)} aria-label={`${t.open} : ${provider.displayName}`}>{t.open}<Arrow aria-hidden="true" /></a>
          </li>
        ))}
      </ul>
      {moreFailed && <p className="provider-error" role="alert">{t.moreError}</p>}
      {hasMore && <button type="button" className="btn btn-primary provider-more" disabled={loadingMore} onClick={onMore} data-testid="button-more-results">{loadingMore ? t.loading : t.more}</button>}
    </section>
  );
}
