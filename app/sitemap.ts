import type { MetadataRoute } from 'next';
import { locales, routes, siteUrl } from '@/lib/i18n';

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.flatMap((r) =>
    locales.map((l) => ({
      url: `${siteUrl}/${l}${r ? `/${r}` : ''}`,
      changeFrequency: 'monthly' as const,
      priority: r === '' ? 1 : 0.8,
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${siteUrl}/${x}${r ? `/${r}` : ''}`])) },
    })),
  );
}
