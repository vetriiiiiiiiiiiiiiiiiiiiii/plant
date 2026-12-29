import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import Mark from './Mark';
import Ar from './Ar';
import { Languages } from './Header';

export default function Footer({ lang, d }: { lang: Locale; d: Dictionary }) {
  const n = d.nav;
  const cols: { t: string; l: [string, string][] }[] = [
    { t: d.footer.shop, l: [['tabletop', n.tabletop], ['gifting', n.gifting], ['gardens', n.gardens], ['supplies', n.supplies], ['farms', n.farms]] },
    { t: d.footer.help, l: [['support', n.support], ['support/tabletop', n.guideTabletop], ['support/gardens', n.guideGardens], ['delivery', n.delivery], ['returns', n.returns], ['warranty', n.warranty]] },
    { t: d.footer.company, l: [['about', n.about], ['contact', n.contact], ['shop-information', n.shopInfo], ['privacy', n.privacy], ['terms', n.terms]] },
  ];
  return (
    <footer className="foot on-moss">
      <div className="wrap">
        <div className="foot-top grid">
          <div className="foot-line">
            <Mark id="mk-f" className="mark mark-l" />
            <p className="h3">
              {d.footer.line}
              <Ar t={d.footer.line} lang={lang} />
            </p>
          </div>
          {cols.map((c) => (
            <nav key={c.t} className="foot-col" aria-label={c.t}>
              <h2 className="small">{c.t}</h2>
              <ul>
                {c.l.map(([r, t]) => (
                  <li key={r}>
                    <Link href={href(lang, r)}>{t}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="foot-end">
          <p className="small muted">{d.footer.range}</p>
          <Languages lang={lang} label={d.ui.language} />
        </div>
      </div>
    </footer>
  );
}
