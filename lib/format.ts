import type { Locale } from './i18n';

/** Rial amounts always carry three decimals. `baisa` is a whole number, 1000 = 1 rial. */
export function money(baisa: number, lang: Locale) {
  const n = (baisa / 1000).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  return lang === 'en' ? `OMR ${n}` : lang === 'ar' ? `${n} ر.ع.` : `${n} عمانی ریال`;
}

/** Fill {placeholders} in a dictionary line. */
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

/** Punctuation differs by script: Arabic and Urdu have their own comma, Urdu its own full stop. */
export const comma = (lang: Locale) => (lang === 'en' ? ', ' : '، ');
export const stop = (lang: Locale) => (lang === 'ur' ? '۔ ' : '. ');
/** A list in running text. */
export const listed = (items: string[], lang: Locale) => items.join(comma(lang));
