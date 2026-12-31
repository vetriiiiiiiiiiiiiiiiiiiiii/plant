import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import Mark, { Word } from './Mark';
import Ar from './Ar';
import { Languages } from './Header';

export default function Footer({ lang, d }: { lang: Locale; d: Dictionary }) {
  const n = d.nav;
  const cols: { t: string; l: [string, string][] }[] = [
    { t: d.footer.shop, l: [['c03', n.c03], ['c08', n.c08], ['compare', n.compare], ['gifting', n.gifting], ['supplies', n.supplies], ['farms', n.farms]] },
    { t: d.footer.help, l: [['support', n.support], ['support/c03', n.guideC03], ['support/c08', n.guideC08], ['delivery', n.delivery], ['returns', n.returns], ['warranty', n.warranty]] },
    { t: d.footer.company, l: [['welcome', n.start], ['about', n.about], ['contact', n.contact], ['shop-information', n.shopInfo], ['privacy', n.privacy], ['terms', n.terms]] },
  ];
  return (
    <footer className="foot on-moss">
      <div className="wrap">
        <div className="foot-top grid">
          <div className="foot-line">
            <div className="foot-logo" role="img" aria-label={d.meta.siteName}>
              <Mark id="mk-f" />
              <Word />
            </div>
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
