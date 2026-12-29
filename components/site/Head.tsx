import type { ReactNode } from 'react';
import type { Locale } from '@/lib/i18n';
import Ar from './Ar';

/** Page title and opening line, on the shared grid. */
export default function Head({ lang, title, sub, children }: { lang: Locale; title: string; sub?: string; children?: ReactNode }) {
  return (
    <header className="phead wrap grid">
      <h1 className="h1">{title}<Ar t={title} lang={lang} /></h1>
      {sub && <p className="lead">{sub}</p>}
      {children}
    </header>
  );
}
