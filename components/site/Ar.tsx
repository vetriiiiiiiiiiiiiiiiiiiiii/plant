import { arabicFor } from '@/lib/arabic';
import type { Locale } from '@/lib/i18n';

/** On English pages, sets the site's own Arabic beside a heading. Renders nothing in Arabic and Urdu. */
export default function Ar({ t, lang, className = 'ar' }: { t: string; lang: Locale; className?: string }) {
  if (lang !== 'en') return null;
  const ar = arabicFor(t);
  return ar ? (
    <span className={className} lang="ar" dir="rtl">
      {ar}
    </span>
  ) : null;
}
