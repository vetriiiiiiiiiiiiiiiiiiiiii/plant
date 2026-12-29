import { arabicFor } from '@/lib/arabic';
import type { Locale } from '@/lib/i18n';

/** On English pages: the site's own Arabic version of a heading, in Ruqaa script. `ar` overrides the lookup. */
export default function Ar({ t, ar, lang }: { t: string; ar?: string; lang: Locale }) {
  if (lang !== 'en') return null;
  const a = ar ?? arabicFor(t);
  return a && a !== t ? <span className="ar" lang="ar" dir="rtl">{a}</span> : null;
}
