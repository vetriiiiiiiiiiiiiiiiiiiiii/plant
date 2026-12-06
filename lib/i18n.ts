export const locales = ['en', 'ar', 'ur'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export const localeMeta: Record<Locale, { label: string; short: string; dir: 'ltr' | 'rtl'; htmlLang: string; og: string }> = {
  en: { label: 'English', short: 'EN', dir: 'ltr', htmlLang: 'en', og: 'en_AE' },
  ar: { label: 'العربية', short: 'ع', dir: 'rtl', htmlLang: 'ar', og: 'ar_AE' },
  ur: { label: 'اردو', short: 'ار', dir: 'rtl', htmlLang: 'ur', og: 'ur_PK' },
};

export function isLocale(v: string | undefined): v is Locale {
  return !!v && (locales as readonly string[]).includes(v);
}

export const routes = ['', 'growing', 'robotics', 'applications', 'about', 'contact'] as const;
export type RouteKey = (typeof routes)[number];

export function href(lang: Locale, route: RouteKey | string = '') {
  return route ? `/${lang}/${route}` : `/${lang}`;
}

/** Replace the locale segment of a pathname. */
export function swapLocale(pathname: string, next: Locale) {
  const parts = pathname.split('/');
  if (isLocale(parts[1])) parts[1] = next;
  else parts.splice(1, 0, next);
  return parts.join('/') || `/${next}`;
}

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100').replace(/\/$/, '');
