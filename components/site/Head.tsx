import type { ReactNode } from 'react';
import { getDictionary } from '@/dictionaries';
import type { Locale } from '@/lib/i18n';
import World from '../world/World';
import type { ViewName } from '../world/views';
import Ar from './Ar';

/** Page title and opening line, in front of a real scene in 3D. */
export default function Head({ lang, title, sub, view = 'desk', children }: { lang: Locale; title: string; sub?: string; view?: ViewName; children?: ReactNode }) {
  return (
    <World view={view} size="low" d={getDictionary(lang).ui}>
      <h1 className="h1">{title}<Ar t={title} lang={lang} /></h1>
      {sub && <p className="lead">{sub}</p>}
      {children}
    </World>
  );
}
