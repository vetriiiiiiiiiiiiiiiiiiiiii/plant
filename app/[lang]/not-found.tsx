import { getDictionary } from '@/dictionaries';
import { locales, type Locale } from '@/lib/i18n';
import Lost from '@/components/site/Lost';

export default function NotFound() {
  const d = Object.fromEntries(
    locales.map((l) => {
      const x = getDictionary(l);
      const links: [string, string][] = [['tabletop', x.nav.tabletop], ['gardens', x.nav.gardens], ['supplies', x.nav.supplies], ['farms', x.nav.farms], ['support', x.nav.support]];
      return [l, { t: x.notFound, links }];
    }),
  ) as unknown as Record<Locale, { t: { title: string; body: string }; links: [string, string][] }>;
  return <Lost d={d} />;
}
