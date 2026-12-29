import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { getDictionary } from '@/dictionaries';
import { CROPS, GARDENS, cropFit, gardens, visible, type Fact, type Garden } from '@/lib/catalogue';
import { comma, listed } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';
import CropGuide from '@/components/shop/CropGuide';
import Finder from '@/components/shop/Finder';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'gardens', 'gardens');
}

export default async function Gardens({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const g = d.gardens;
  const open = <span className="st">{d.ui.open}</span>;
  const say = <T,>(f: Fact<T>, show: (v: T) => ReactNode) => (visible(f) && f.value !== undefined ? <span className={f.status === 'confirmed' ? undefined : 'st st-plan'}>{show(f.value)}</span> : open);
  const rows: { k: string; v: (x: Garden) => ReactNode }[] = [
    { k: g.rows.positions, v: (x) => <b className="h3 num">{gardens[x].positions.value}</b> },
    { k: g.rows.place, v: (x) => say(gardens[x].place, (v) => g.values[v]) },
    { k: g.rows.starters, v: (x) => say(gardens[x].allowance, (v) => <span className="num">{v}</span>) },
    { k: g.rows.crops, v: (x) => <span>{listed(CROPS.filter((c) => cropFit[c][x] === 'yes').map((c) => d.cat.crops[c]), lang)}</span> },
    { k: g.rows.water, v: (x) => say(gardens[x].water, (v) => g.values[v]) },
    { k: g.rows.upkeep, v: () => g.values.upkeep },
    { k: g.rows.footprint, v: (x) => say(gardens[x].footprint, (v) => v) },
    { k: g.rows.height, v: (x) => say(gardens[x].height, (v) => v) },
    { k: g.rows.light, v: (x) => say(gardens[x].light, (v) => v) },
    { k: g.rows.price, v: () => d.ui.onRequest },
    { k: g.rows.running, v: () => g.values.running },
  ];
  return (
    <>
      <section className="gard gard-top">
        <div className="wrap grid gard-head">
          <h1 className="h1">{g.title}<Ar t={g.title} lang={lang} /></h1>
          <p className="lead">{g.sub}</p>
        </div>
        <figure className="gard-pic"><Pic name="gardens/pair" alt={`${d.cat.systems.g12}${comma(lang)}${d.cat.systems.g30}`} sizes="(max-width: 700px) 200vw, 100vw" priority /></figure>
        <div className="wrap">
          <div className="gard-two" dir="ltr">
            {GARDENS.map((x) => (
              <Link key={x} href={href(lang, `gardens/${x.slice(1)}`)} dir={lang === 'en' ? 'ltr' : 'rtl'}>
                <b className="big num">{x.slice(1)}</b>
                <span>
                  <span className="h4">{g.values[x === 'g12' ? 'counter' : 'floor']}</span>
                  <span className="link">{x === 'g12' ? d.home.gardens.cta12 : d.home.gardens.cta30}</span>
                </span>
              </Link>
            ))}
          </div>
          <p className="gard-end"><span className="small muted">{d.home.gardens.scale} {d.ui.render}.</span></p>
        </div>
      </section>

      <section className="section"><div className="wrap"><Finder lang={lang} d={g} systems={d.cat.systems} /></div></section>

      <section className="section band" id="compare">
        <div className="wrap">
          <h2 className="h2">{g.compareTitle}<Ar t={g.compareTitle} lang={lang} /></h2>
          {/* the roles keep it a table for screen readers when a phone stacks the rows */}
          <table className="versus" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <td role="cell" />
                {GARDENS.map((x) => <th key={x} scope="col" role="columnheader"><Link className="link" href={href(lang, `gardens/${x.slice(1)}`)}>{d.cat.systems[x]}</Link></th>)}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.map((r) => (
                <tr key={r.k} role="row">
                  <th scope="row" role="rowheader">{r.k}</th>
                  {GARDENS.map((x) => <td key={x} role="cell">{r.v(x)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small muted versus-note"><span className="st st-plan">{d.ui.plannedNote}</span></p>
        </div>
      </section>

      <section className="section" id="crops">
        <div className="wrap">
          <div className="grid two-head">
            <h2 className="h2">{g.cropsTitle}<Ar t={g.cropsTitle} lang={lang} /></h2>
            <p className="lead">{g.cropsBody}</p>
          </div>
          <CropGuide lang={lang} d={g} cat={{ crops: d.cat.crops, groups: d.cat.groups, systems: d.cat.systems, supplies: d.cat.supplies, formats: d.cat.formats }} />
          <p className="acts end-acts">
            <Link className="btn" href={href(lang, 'supplies')}>{d.nav.supplies}</Link>
            <Link className="link" href={href(lang, 'support/gardens')}>{d.nav.guideGardens}</Link>
          </p>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: g.title, route: 'gardens' }])} />
    </>
  );
}
