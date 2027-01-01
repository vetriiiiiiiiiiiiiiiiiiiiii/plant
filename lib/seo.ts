import type { Metadata } from 'next';
import { getDictionary, type Dictionary } from '@/dictionaries';
import { defaultLocale, locales, localeMeta, siteUrl, type Locale } from './i18n';
import { SITE } from './site';

export type MetaKey = Exclude<keyof Dictionary['meta'], 'siteName'>;

const picture = (route: string) => (route.startsWith('c08') || route === 'support/c08' ? 'c08' : route.startsWith('compare') || route === 'welcome' ? 'both' : route.startsWith('farm') ? 'farms' : route.startsWith('gifting') ? 'gifting' : 'c03');

export function pageMetadata(lang: Locale, key: MetaKey, route = '', index = true): Metadata {
  const d = getDictionary(lang);
  const m = d.meta[key];
  const path = route ? `/${route}` : '';
  const url = `${siteUrl}/${lang}${path}`;
  const languages: Record<string, string> = {};
  locales.forEach((l) => (languages[localeMeta[l].htmlLang] = `${siteUrl}/${l}${path}`));
  languages['x-default'] = `${siteUrl}/${defaultLocale}${path}`;
  const image = { url: `${siteUrl}${SITE.pics}/share/${picture(route)}.jpg`, width: 1200, height: 630, alt: d.meta.siteName };
  return {
    title: m.title,
    description: m.description,
    metadataBase: new URL(siteUrl),
    alternates: { canonical: url, languages },
    robots: index ? undefined : { index: false, follow: false },
    openGraph: { type: 'website', title: m.title, description: m.description, url, siteName: d.meta.siteName, locale: localeMeta[lang].og, alternateLocale: locales.filter((l) => l !== lang).map((l) => localeMeta[l].og), images: [image] },
    twitter: { card: 'summary_large_image', title: m.title, description: m.description, images: [image.url] },
  };
}

/** Breadcrumb data for search engines. */
export function crumbs(lang: Locale, trail: { name: string; route: string }[]) {
  const d = getDictionary(lang);
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: d.ui.home, route: '' }, ...trail].map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: `${siteUrl}/${lang}${t.route ? `/${t.route}` : ''}` })),
  };
}

export const faqData = (items: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
