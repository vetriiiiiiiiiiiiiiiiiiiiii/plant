import { arabicFor } from '@/lib/arabic';
import type { Locale } from '@/lib/i18n';

/** On English pages, sets the Arabic for a label beside it. Renders nothing in AR/UR. */
export default function ArPair({ en, lang, className = 'ar-pair' }: { en: string; lang: Locale; className?: string }) {
  if (lang !== 'en') return null;
  const ar = arabicFor(en);
  if (!ar) return null;
  return (
    <span className={className} lang="ar" dir="rtl">
      {ar}
    </span>
  );
}
