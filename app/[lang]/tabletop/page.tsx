import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@/dictionaries';
import { arabicFor } from '@/lib/arabic';
import { FINISHES, LATIN, PLANTS, tabletop, visible } from '@/lib/catalogue';
import { href, type Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';
import Selector from '@/components/shop/Selector';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'tabletop', 'tabletop');
}

export default async function Tabletop({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const t = d.tabletop;
  const h = d.home.buy;
  return (
    <>
      <Selector as="h1" lang={lang} d={{ selector: d.selector, plants: d.cat.plants, casings: d.cat.casings, finishes: d.cat.finishes, ui: d.ui, title: t.title, body: t.sub, ar: lang === 'en' ? arabicFor(t.title) : undefined, pets: d.cat.pets }} />

      <section className="section band">
        <div className="wrap">
          <h2 className="h2">{t.compareTitle}<Ar t={t.compareTitle} lang={lang} /></h2>
          <ul className="trio">
            {PLANTS.map((p) => (
              <li key={p}>
                <Pic name={`selector/${p}-round-lime`} alt="" sizes="(min-width: 700px) 30vw, 50vw" />
                <div>
                  <h3 className="h3">{d.cat.plants[p].name}</h3>
                  <p className="small muted" lang="la" dir="ltr">{LATIN[p]}</p>
                </div>
                <dl className="facts">
                  {(['shape', 'light', 'water', 'note'] as const).map((k) => (
                    <div key={k}><dt>{t.rows[k]}</dt><dd>{d.cat.plants[p][k]}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="note-line trio-note">{d.cat.pets}</p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="grid two-head">
            <h2 className="h2">{t.finishTitle}<Ar t={t.finishTitle} lang={lang} /></h2>
            <p className="lead">{t.finishBody}</p>
          </div>
          <ul className="fins">
            {FINISHES.map((f) => (
              <li key={f}>
                <span className="fin-pair">
                  {(['light', 'dark'] as const).map((s) => (
                    <span key={s} className="fin" data-s={s}>
                      <Pic name={`selector/plate-${s}`} alt="" sizes="60vw" className="fin-plate" />
                      <Pic name={`selector/zz-round-${f}`} alt={`${d.cat.finishes[f].name}. ${d.selector[s]}`} sizes="(min-width: 1024px) 34vw, 80vw" className="fin-pot" />
                    </span>
                  ))}
                </span>
                <h3 className="h4">{d.cat.finishes[f].name}</h3>
                <p className="muted">{d.cat.finishes[f].note}</p>
              </li>
            ))}
          </ul>
          <p className="note-r">{d.ui.render}</p>
        </div>
      </section>

      <section className="section band">
        <div className="wrap grid">
          <div className="half">
            <h2 className="h2">{h.title}<Ar t={h.title} lang={lang} /></h2>
            <ul className="things">
              {visible(tabletop.contents) && tabletop.contents.value!.map((k) => <li key={k} className="h3">{d.cat.contents[k]}</li>)}
            </ul>
            <p className="muted">{h.note}</p>
          </div>
          <div className="side">
            <h3 className="h4">{t.openTitle}</h3>
            <p className="muted">{t.openBody}</p>
            <ul className="lines opens">{t.openItems.map((x) => <li key={x}><span className="st">{x}</span></li>)}</ul>
            <h3 className="h4">{h.beforeTitle}</h3>
            <ul className="lines">{h.before.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="link-row">
              <Link className="link" href={href(lang, 'support/tabletop')}>{t.guide}</Link>
              <Link className="link" href={href(lang, 'delivery')}>{d.nav.delivery}</Link>
              <Link className="link" href={href(lang, 'warranty')}>{d.nav.warranty}</Link>
              <Link className="link" href={href(lang, 'gifting')}>{d.nav.gifting}</Link>
            </p>
          </div>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: t.title, route: 'tabletop' }])} />
    </>
  );
}
