import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { getDictionary } from '@/dictionaries';
import { CROPS, SYSTEMS, coloursOf, cropFit, models, visible, type Fact, type System } from '@/lib/catalogue';
import { comma, fill, listed } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Json from '@/components/site/Json';
import World from '@/components/world/World';
import CropGuide from '@/components/shop/CropGuide';
import Finder from '@/components/shop/Finder';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'compare', 'compare');
}

export default async function Compare({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const c = d.compare, v = c.values;
  const open = <span className="st">{d.ui.open}</span>;
  const say = <T,>(f: Fact<T>, show: (x: T) => ReactNode) => (visible(f) && f.value !== undefined ? <span className={f.status === 'confirmed' ? undefined : 'st st-plan'}>{show(f.value)}</span> : open);
  const rows: { k: string; v: (m: System) => ReactNode }[] = [
    { k: c.rows.positions, v: (m) => <b className="h3 num">{models[m].positions.value}</b> },
    { k: c.rows.place, v: (m) => say(models[m].place, (x) => v[x]) },
    { k: c.rows.crops, v: (m) => listed(CROPS.filter((k) => cropFit[k][m] === 'yes').map((k) => d.cat.crops[k]), lang) },
    { k: c.rows.lamp, v: (m) => say(models[m].lamp, (x) => v[x]) },
    { k: c.rows.slides, v: (m) => say(models[m].slides, () => v.slides) },
    { k: c.rows.mark, v: (m) => say(models[m].mark, () => v.mark) },
    { k: c.rows.colours, v: (m) => listed(coloursOf(m).map((k) => d.cat.colours[k]), lang) },
    { k: c.rows.base, v: (m) => say(models[m].base, (x) => fill(v.base, x)) },
    { k: c.rows.upkeep, v: () => v.upkeep },
    { k: c.rows.price, v: () => d.ui.onRequest },
    { k: c.rows.running, v: () => v.running },
  ];
  return (
    <>
      <World view="about" alt={`${d.cat.systems.c03}${comma(lang)}${d.cat.systems.c08}`} d={d.ui}>
        <h1 className="h1">{c.title}<Ar t={c.title} lang={lang} /></h1>
        <p className="lead">{c.sub}</p>
        <div className="acts">
          <a className="btn" href="#finder">{d.home.c08.help}</a>
          <a className="link" href="#lines">{c.tableTitle}</a>
        </div>
      </World>

      <section className="section"><div className="wrap"><Finder lang={lang} d={c} systems={d.cat.systems} /></div></section>

      <section className="section band" id="lines">
        <div className="wrap">
          <h2 className="h2">{c.tableTitle}<Ar t={c.tableTitle} lang={lang} /></h2>
          {/* the roles keep it a table for screen readers when a phone stacks the rows */}
          <table className="versus" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <td role="cell" />
                {SYSTEMS.map((m) => <th key={m} scope="col" role="columnheader"><Link className="link" href={href(lang, m)}>{d.cat.systems[m]}</Link></th>)}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.map((r) => (
                <tr key={r.k} role="row">
                  <th scope="row" role="rowheader">{r.k}</th>
                  {SYSTEMS.map((m) => <td key={m} role="cell">{r.v(m)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" id="crops">
        <div className="wrap">
          <div className="grid two-head">
            <h2 className="h2">{c.cropsTitle}<Ar t={c.cropsTitle} lang={lang} /></h2>
            <p className="lead">{c.cropsBody}</p>
          </div>
          <CropGuide lang={lang} d={c} cat={{ crops: d.cat.crops, groups: d.cat.groups, systems: d.cat.systems, supplies: d.cat.supplies, formats: d.cat.formats }} />
          <p className="acts end-acts">
            <Link className="btn" href={href(lang, 'supplies')}>{d.nav.supplies}</Link>
            <Link className="link" href={href(lang, 'support')}>{d.support.guidesTitle}</Link>
          </p>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: c.title, route: 'compare' }])} />
    </>
  );
}
