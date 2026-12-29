import type { MetadataRoute } from 'next';
import { locales, routes, siteUrl } from '@/lib/i18n';

const url = (l: string, r: string) => `${siteUrl}/${l}${r ? `/${r}` : ''}`;

export default function sitemap(): MetadataRoute.Sitemap {
  return routes
    .filter((r) => r !== 'list')
    .flatMap((r) =>
      locales.map((l) => ({
        url: url(l, r),
        changeFrequency: 'monthly' as const,
        priority: r === '' ? 1 : ['tabletop', 'gardens', 'supplies', 'farms', 'gifting'].includes(r) ? 0.8 : 0.5,
        alternates: { languages: Object.fromEntries(locales.map((x) => [x, url(x, r)])) },
      })),
    );
}
