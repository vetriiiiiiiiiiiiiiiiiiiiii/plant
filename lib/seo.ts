import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { locales, localeMeta, siteUrl, type Locale } from './i18n';

type PageKey = 'home' | 'growing' | 'robotics' | 'applications' | 'about' | 'contact';

export function pageMetadata(lang: Locale, key: PageKey): Metadata {
  const d = getDictionary(lang);
  const m = d.meta[key];
  const route = key === 'home' ? '' : `/${key}`;
  const languages: Record<string, string> = {};
  locales.forEach((l) => (languages[localeMeta[l].htmlLang] = `${siteUrl}/${l}${route}`));
  languages['x-default'] = `${siteUrl}/en${route}`;
  return {
    title: m.title,
    description: m.description,
    metadataBase: new URL(siteUrl),
    alternates: { canonical: `${siteUrl}/${lang}${route}`, languages },
    openGraph: {
      type: 'website',
      title: m.title,
      description: m.description,
      url: `${siteUrl}/${lang}${route}`,
      siteName: d.meta.siteName,
      locale: localeMeta[lang].og,
      alternateLocale: locales.filter((l) => l !== lang).map((l) => localeMeta[l].og),
    },
    twitter: { card: 'summary_large_image', title: m.title, description: m.description },
  };
}
