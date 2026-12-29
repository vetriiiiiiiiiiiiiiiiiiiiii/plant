import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/dictionaries';
import { arabicFor } from '@/lib/arabic';
import { CROPS, gardens, shopItems, visible, type Garden } from '@/lib/catalogue';
import { comma, listed } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';
import Ar from '@/components/site/Ar';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';
import AddSupply from '@/components/shop/AddButton';
import Starters, { SizeSwitch } from '@/components/shop/Starters';

type P = { params: Promise<{ lang: Locale; size: string }> };
export const generateStaticParams = () => [{ size: '12' }, { size: '30' }];
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, size } = await params;
  return pageMetadata(lang, size === '30' ? 'g30' : 'g12', `gardens/${size}`);
}

export default async function GardenPage({ params }: P) {
  const { lang, size } = await params;
  if (size !== '12' && size !== '30') notFound();
  const g = `g${size}` as Garden;
  const d = getDictionary(lang);
  const t = d.garden;
  const f = gardens[g];
  const v = d.gardens;
  const sd = { garden: t, crops: d.cat.crops, systems: d.cat.systems, ui: d.ui, ar: lang === 'en' ? arabicFor(t.startersTitle) : undefined };
  const word = { add: d.ui.add, added: d.ui.added, view: d.ui.viewList };
  const facts: [string, string | undefined][] = [
    [v.rows.positions, String(f.positions.value)],
    [v.rows.place, visible(f.place) ? v.values[f.place.value!] : undefined],
    [v.rows.water, visible(f.water) ? v.values.top : undefined],
    [v.rows.footprint, visible(f.footprint) ? f.footprint.value : undefined],
    [v.rows.height, visible(f.height) ? f.height.value : undefined],
    [v.rows.light, visible(f.light) ? f.light.value : undefined],
  ];
  const fits = shopItems().filter((s) => s.fits[g] === 'yes');
  return (
    <>
      <section className={`gp gp-${size}`}>
        <figure className="gp-pic"><Pic name={`gardens/${size}`} alt={t[g].title} sizes={size === '12' ? '(min-width: 1024px) 66vw, 100vw' : '(min-width: 1024px) 50vw, 100vw'} priority /></figure>
        <div className="wrap grid">
          <div className="gp-text">
            <SizeSwitch lang={lang} garden={g} d={sd} />
            <h1 className="h1">{t[g].title}<Ar t={t[g].title} lang={lang} /></h1>
            <p className="lead">{t[g].sub}</p>
            <div className="acts">
              <a className="btn" href="#starters">{t.startersTitle}</a>
              <Link className="link" href={`${href(lang, 'gardens')}#compare`}>{v.compareTitle}</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid">
          <div className="half">
            <h2 className="h2">{t.boxTitle}<Ar t={t.boxTitle} lang={lang} /></h2>
            <p className="muted">{t.included}</p>
            <ul className="things">
              {visible(f.contents) && f.contents.value!.map((k) => (
                <li key={k} className="h3">{d.cat.contents[k]}{k === 'starters' && <b className="num things-n">{f.allowance.value}</b>}</li>
              ))}
            </ul>
          </div>
          <div className="side">
            <h3 className="h4">{t.factsTitle}</h3>
            <dl className="facts">
              {facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x ? <span className="num">{x}</span> : <span className="st">{d.ui.open}</span>}</dd></div>)}
            </dl>
            <h3 className="h4">{t.needed}</h3>
            <ul className="lines">{t.neededItems.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>
      </section>

      <Starters lang={lang} garden={g} d={sd} />

      <section className="section">
        <div className="wrap">
          <h2 className="h2">{t.journeyTitle}<Ar t={t.journeyTitle} lang={lang} /></h2>
          <ol className="path">
            {t.journey.map((s, i) => (
              <li key={s.k} style={{ ['--l' as string]: (i + 1) / t.journey.length }}>
                <h3 className="h4">{s.k}</h3>
                <p>{s.v}</p>
              </li>
            ))}
          </ol>
          <p className="muted">{t.journeyNote} <Link className="link" href={href(lang, 'support/gardens')}>{t.guide}</Link></p>
        </div>
      </section>

      <section className="section band" id="fits">
        <div className="wrap">
          <div className="grid two-head">
            <h2 className="h2">{t.fitsTitle}<Ar t={t.fitsTitle} lang={lang} /></h2>
            <p className="lead">{t.extrasNote}</p>
          </div>
          <ul className="fitlist">
            {fits.map((s) => (
              <li key={s.sku}>
                <img src={`${SITE.media}/supplies/${s.image}-480.webp`} width={480} height={480} alt="" loading="lazy" />
                <div>
                  <h3 className="h4">{d.cat.supplies[s.sku]}</h3>
                  <p className="muted">{d.cat.formats[s.image]}{comma(lang)}<span className="num">{s.pack.value}</span> {d.cat.units[s.image]}</p>
                  {s.mix && <p className="small">{listed(CROPS.filter((c) => s.mix![c]).map((c) => `${d.cat.crops[c]}\u00a0${s.mix![c]}`), lang)}</p>}
                  <p className="small muted">{d.ui.onRequest}</p>
                </div>
                <AddSupply lang={lang} sku={s.sku} system={g} t={{ ...word, name: d.cat.supplies[s.sku] }} />
              </li>
            ))}
          </ul>
          <p className="end-acts"><Link className="link" href={`${href(lang, 'supplies')}?for=${g}`}>{d.nav.supplies}</Link></p>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: v.title, route: 'gardens' }, { name: d.cat.systems[g], route: `gardens/${size}` }])} />
    </>
  );
}
