import { getDictionary } from '@/dictionaries';
import type { Category } from '@/lib/catalogue';
import type { Locale } from '@/lib/i18n';
import { crumbs } from '@/lib/seo';
import Ar from '../site/Ar';
import Head from '../site/Head';
import Json from '../site/Json';
import Pic from '../site/Pic';
import Shelf from './Shelf';

/** The shelf page, for everything or for one category. */
export default function SuppliesPage({ lang, category }: { lang: Locale; category?: Category }) {
  const d = getDictionary(lang);
  const s = d.shop;
  const title = category ? d.cat.categories[category].name : s.title;
  const trail = [{ name: s.title, route: 'supplies' }, ...(category ? [{ name: title, route: `supplies/${category}` }] : [])];
  return (
    <>
      <section className="shelf-page">
        <Head lang={lang} title={title} sub={s.sub} />
        <div className="wrap">
          <Shelf lang={lang} category={category} d={{ shop: s, ui: d.ui, cat: { systems: d.cat.systems, categories: d.cat.categories, formats: d.cat.formats, supplies: d.cat.supplies, units: d.cat.units, crops: d.cat.crops }, nav: { chooseSystem: d.nav.chooseSystem, browseAll: d.nav.browseAll } }} />
        </div>
      </section>
      <section className="section band">
        <div className="wrap">
          <h2 className="h2">{s.whatTitle}<Ar t={s.whatTitle} lang={lang} /></h2>
          <ul className="five">
            {(['pods', 'inserts', 'seeds', 'food', 'cartridge'] as const).map((k) => {
              const seeds = k === 'pods' || k === 'seeds';
              const food = k === 'food';
              return (
                <li key={k}>
                  <Pic name={`supplies/${k}`} alt="" sizes="(min-width: 1024px) 18vw, 45vw" />
                  <h3 className="h4">{d.cat.formats[k]}</h3>
                  <p>{s.what[k]}</p>
                  <p className="small five-st">
                    <span className={seeds ? 'st st-yes' : 'st st-no'}>{s.seedsIn}: {seeds ? d.ui.yes : d.ui.no}</span>
                    {k !== 'pods' && <span className={food ? 'st st-yes' : 'st st-no'}>{s.foodIn}: {food ? d.ui.yes : d.ui.no}</span>}
                    {k === 'pods' && <span className="st">{s.foodIn}: {d.ui.open}</span>}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <Json data={crumbs(lang, trail)} />
    </>
  );
}
