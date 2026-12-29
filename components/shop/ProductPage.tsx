import Link from 'next/link';
import { getDictionary } from '@/dictionaries';
import { arabicFor } from '@/lib/arabic';
import { coloursOf, models, shopItems, visible, type System } from '@/lib/catalogue';
import { comma, fill, listed } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { crumbs } from '@/lib/seo';
import Ar from '../site/Ar';
import Json from '../site/Json';
import Pic from '../site/Pic';
import AddSupply from './AddButton';
import Chooser from './Chooser';
import Size from './Size';

type Shot = { n: 'c03-stone' | 'c03-three' | 'c03-peppers' | 'c08-black' | 'c08-heights' | 'c08-peppers' | 'c08-trio'; r: number; white?: true };
/** Product pictures in rows, whole and uncut: `r` is width by height, so a row fills the page at one height. `white`: shot on white, laid on the page's own ground. */
const SHOTS: Record<System, Shot[][]> = {
  c03: [[{ n: 'c03-stone', r: 0.608 }, { n: 'c03-three', r: 0.884 }, { n: 'c03-peppers', r: 0.919, white: true }]],
  c08: [[{ n: 'c08-black', r: 1.5 }, { n: 'c08-peppers', r: 0.64, white: true }], [{ n: 'c08-heights', r: 1.296 }, { n: 'c08-trio', r: 1.278, white: true }]],
};
const PARTS = ['lamp', 'pole', 'gauge', 'dome', 'basket', 'sponge'] as const;

/** What is in the box, with the numbers filled in. `note` belongs to the planned list and is left out with it. */
export function Contents({ lang, model, className = 'things', item = 'h3', note }: { lang: Locale; model: System; className?: string; item?: string; note?: string }) {
  const d = getDictionary(lang), f = models[model];
  if (!visible(f.contents)) return <p className="box-open"><span className="st">{d.ui.open}</span></p>;
  return (
    <>
      <ul className={className}>{f.contents.value!.map((k) => <li key={k} className={item}>{fill(d.cat.contents[k], { model: d.cat.systems[model], n: f.parts })}</li>)}</ul>
      {note && <p className="muted">{note}</p>}
    </>
  );
}

/** One page for both products. Everything on it comes from the catalogue and the dictionaries. */
export default function ProductPage({ lang, model }: { lang: Locale; model: System }) {
  const d = getDictionary(lang), t = d.product, f = models[model], m = { model: d.cat.systems[model] }, h = d.home.buy;
  const other: System = model === 'c03' ? 'c08' : 'c03';
  const fits = shopItems().filter((s) => s.fits[model] === 'yes');
  const colours = coloursOf(model);
  return (
    <>
      <Chooser as="h1" switcher lang={lang} model={model} title={t[model].title} body={t[model].sub} more={{ href: `${href(lang, 'compare')}#lines`, text: d.nav.compare }}
        d={{ chooser: d.chooser, product: t, crops: d.cat.crops, colours: d.cat.colours, systems: d.cat.systems, ui: d.ui }} />

      <section className="shots" aria-label={t.realTitle[model]}>
        <div className="wrap">
          <h2 className="h2">{t.realTitle[model]}<Ar t={t.realTitle[model]} lang={lang} /></h2>
          {SHOTS[model].map((row) => (
            <ul key={row[0].n} className="shots-row">
              {row.map(({ n, r, white }) => (
                <li key={n} style={{ ['--r' as string]: r }}>
                  <Pic name={`photo/${n}`} alt={d.photos[n]} sizes={`(min-width: 43.75em) ${Math.round((r / row.reduce((a, x) => a + x.r, 0)) * 92)}vw, 92vw`} className={white ? 'on-white' : undefined} />
                </li>
              ))}
            </ul>
          ))}
          <p className="note-r">{d.ui.photo}</p>
        </div>
      </section>

      <section className="section band">
        <div className="wrap grid what">
          <div className="what-pic"><Pic name={`photo/${model}-empty`} alt={d.photos[`${model}-empty`]} sizes="(min-width: 64em) 40vw, 80vw" className="on-white" /></div>
          <div className="what-list">
            <h2 className="h2">{t.partsTitle}<Ar t={t.partsTitle} lang={lang} /></h2>
            <dl className="facts">{PARTS.map((k) => <div key={k}><dt>{t.parts[k].k}</dt><dd>{t.parts[k].v[model]}</dd></div>)}</dl>
          </div>
        </div>
      </section>

      {/* only once the measurements are known */}
      {f.base.value && (
        <section className="section">
          <div className="wrap grid room">
            <div className="room-text">
              <h2 className="h2">{t.sizeTitle}<Ar t={t.sizeTitle} lang={lang} /></h2>
              <p className="lead">{t.sizeBody}</p>
            </div>
            <div className="room-pic"><Size label={t.sizeLabel} /></div>
          </div>
        </section>
      )}

      <section className={f.base.value ? 'section band' : 'section'} id="box">
        <div className="wrap grid">
          <div className="half">
            <h2 className="h2">{t.boxTitle}<Ar t={t.boxTitle} lang={lang} /></h2>
            <p className="muted">{t.included}{colours.length > 1 && `. ${d.compare.rows.colours}: ${listed(colours.map((c) => d.cat.colours[c]), lang)}`}</p>
            <Contents lang={lang} model={model} note={h.note} />
          </div>
          <div className="side">
            <h3 className="h4">{t.needed}</h3>
            <ul className="lines">{t.neededItems.map((x) => <li key={x}>{x}</li>)}</ul>
            <h3 className="h4">{t.openTitle}</h3>
            <p className="muted">{t.openBody}</p>
            <ul className="lines opens">{t.openItems[model].map((x) => <li key={x}><span className="st">{x}</span></li>)}</ul>
            <h3 className="h4">{h.beforeTitle}</h3>
            <ul className="lines">{h.before.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="link-row">
              <Link className="link" href={href(lang, `support/${model}`)}>{t.guide}</Link>
              <Link className="link" href={href(lang, 'delivery')}>{d.nav.delivery}</Link>
              <Link className="link" href={href(lang, 'warranty')}>{d.nav.warranty}</Link>
              <Link className="link" href={href(lang, 'gifting')}>{d.nav.gifting}</Link>
            </p>
          </div>
        </div>
      </section>

      <section className={f.base.value ? 'section' : 'section band'} id="fits">
        <div className="wrap">
          <div className="grid two-head">
            <h2 className="h2">{fill(t.fitsTitle, m)}<Ar t={fill(t.fitsTitle, m)} ar={lang === 'en' ? fill(arabicFor(t.fitsTitle) ?? '', m) : undefined} lang={lang} /></h2>
            <p className="lead">{t.extras}. {t.extrasNote}</p>
          </div>
          <ul className="fitlist">
            {fits.map((s) => (
              <li key={s.sku}>
                <Pic name={`item/${s.image}`} alt="" sizes="(min-width: 64em) 22vw, 45vw" />
                <div>
                  <h3 className="h4">{d.cat.supplies[s.sku]}</h3>
                  <p className="muted">{d.cat.formats[s.image]}{comma(lang)}<span className="num">{s.pack.value}</span> {d.cat.units[s.image]}</p>
                  <p className="small muted">{d.ui.onRequest}</p>
                </div>
                <AddSupply lang={lang} sku={s.sku} system={model} t={{ add: d.ui.add, added: d.ui.added, view: d.ui.viewList, name: d.cat.supplies[s.sku] }} />
              </li>
            ))}
          </ul>
          <p className="acts end-acts">
            <Link className="btn" href={href(lang, other)}>{t.other[model]}</Link>
            <Link className="link" href={`${href(lang, 'supplies')}?for=${model}`}>{d.nav.supplies}</Link>
          </p>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: t[model].title, route: model }])} />
    </>
  );
}
