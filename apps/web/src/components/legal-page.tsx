import type { MouseEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, FileText, TriangleAlert } from 'lucide-react';

import type { Language } from '../lib/catalog';
import './legal-page.css';

export type LegalCopy = {
  kicker: string; title: string; draft: string; updated: string; intro: string; back: string;
  sections: { title: string; body: ReactNode[] }[];
};

type Props = { language: Language; copy: LegalCopy; onNavigateHome: () => void; testId: string };

/** Shared layout of the privacy policy and the terms of use. */
export function LegalPage({ language, copy: t, onNavigateHome, testId }: Props) {
  const Back = language === 'ar' ? ArrowRight : ArrowLeft;
  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onNavigateHome();
  };

  return (
    <div className="legal-page" data-testid={`page-${testId}`}>
      <div className="container legal-container">
        <a href="/" className="legal-back" onClick={goHome} data-testid={`link-${testId}-home`}><Back aria-hidden="true" />{t.back}</a>
        <p className="legal-draft" role="note"><TriangleAlert aria-hidden="true" /><strong>{t.draft}</strong></p>
        <header className="legal-header">
          <span className="legal-icon" aria-hidden="true"><FileText /></span>
          <span className="section-kicker">{t.kicker}</span>
          <h1 className="display-title">{t.title}</h1>
          <p className="legal-intro">{t.intro}</p>
        </header>
        <div className="legal-sections">
          {t.sections.map((section, index) => (
            <section key={section.title} className="legal-section" aria-labelledby={`legal-s${index}`}>
              <h2 id={`legal-s${index}`}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{section.title}</h2>
              {section.body.map((part, partIndex) => typeof part === 'string' ? <p key={partIndex}>{part}</p> : part)}
            </section>
          ))}
        </div>
        <p className="legal-updated">{t.updated}</p>
        <a href="/" className="btn btn-quiet" onClick={goHome} data-testid={`link-${testId}-home-bottom`}><Back aria-hidden="true" />{t.back}</a>
      </div>
    </div>
  );
}
