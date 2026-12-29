import { getDictionary } from '@/dictionaries';
import { locales, type Locale } from '@/lib/i18n';
import Lost from '@/components/site/Lost';

export default function NotFound() {
  const d = Object.fromEntries(
    locales.map((l) => {
      const x = getDictionary(l);
      const links: [string, string][] = [['c03', x.nav.c03], ['c08', x.nav.c08], ['supplies', x.nav.supplies], ['farms', x.nav.farms], ['support', x.nav.support]];
      return [l, { t: x.notFound, links, ui: { motionStop: x.ui.motionStop, motionGo: x.ui.motionGo, render: x.ui.render } }];
    }),
  ) as unknown as Record<Locale, { t: { title: string; body: string }; links: [string, string][]; ui: { motionStop: string; motionGo: string; render: string } }>;
  return <Lost d={d} />;
}
