'use client';

import World from '../world/World';
import type { MotionWords } from '../world/Pause';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Dictionary } from '@/dictionaries';
import { defaultLocale, href, isLocale, type Locale } from '@/lib/i18n';

type D = Record<Locale, { t: Dictionary['notFound']; links: [string, string][]; ui: MotionWords }>;

/** A not-found page cannot read the route on the server, so it picks its language here. */
export default function Lost({ d }: { d: D }) {
  const seg = usePathname().split('/')[1];
  const lang = isLocale(seg) ? seg : defaultLocale;
  return (
    <World view="desk" d={d[lang].ui}>
      <h1 className="h1">{d[lang].t.title}</h1>
      <p className="lead">{d[lang].t.body}</p>
      <ul className="lines">{d[lang].links.map(([r, t]) => <li key={r}><Link href={href(lang, r)}>{t}</Link></li>)}</ul>
    </World>
  );
}
