import type { Locale } from '@/lib/i18n';
import en, { type Dictionary } from './en';
import ar from './ar';
import ur from './ur';

const dictionaries: Record<Locale, Dictionary> = { en, ar, ur };
export function getDictionary(lang: Locale): Dictionary {
  return dictionaries[lang];
}
export type { Dictionary };
