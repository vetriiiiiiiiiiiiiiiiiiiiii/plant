export const locales = ['en', 'ar', 'ur'] as const;
export type Locale = (typeof locales)[number];
/** The language of the bare address. Readers change it in the menu, and the choice is remembered. */
export const defaultLocale: Locale = 'ar';

export const localeMeta: Record<Locale, { label: string; short: string; dir: 'ltr' | 'rtl'; htmlLang: string; og: string }> = {
  en: { label: 'English', short: 'EN', dir: 'ltr', htmlLang: 'en', og: 'en_OM' },
  ar: { label: 'العربية', short: 'ع', dir: 'rtl', htmlLang: 'ar', og: 'ar_OM' },
  ur: { label: 'اردو', short: 'ار', dir: 'rtl', htmlLang: 'ur', og: 'ur_PK' },
};

export function isLocale(v: string | undefined): v is Locale {
  return !!v && (locales as readonly string[]).includes(v);
}

/** Every public page. The sitemap, tests and language switch use this list. */
export const POLICIES = ['delivery', 'returns', 'warranty', 'privacy', 'terms', 'shop-information'] as const;
export type Policy = (typeof POLICIES)[number];
export const routes = [
  '', 'welcome', 'c03', 'c08', 'compare', 'gifting', 'supplies', 'supplies/pods', 'supplies/plant-food', 'supplies/seeds', 'supplies/spares',
  'farms', 'support', 'support/c03', 'support/c08', 'list', 'about', 'contact', ...POLICIES,
] as const;
export type Route = (typeof routes)[number];

export function href(lang: Locale, route: string = '') {
  return route ? `/${lang}/${route}` : `/${lang}`;
}

/** Replace the locale segment of a pathname. */
export function swapLocale(pathname: string, next: Locale) {
  const parts = pathname.split('/');
  if (isLocale(parts[1])) parts[1] = next;
  else parts.splice(1, 0, next);
  return parts.join('/') || `/${next}`;
}

/** The public address, for search engines and shared links: your own domain if set, else the one Vercel gives. */
const onVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || (onVercel ? `https://${onVercel}` : 'http://localhost:3100')).replace(/\/$/, '');
