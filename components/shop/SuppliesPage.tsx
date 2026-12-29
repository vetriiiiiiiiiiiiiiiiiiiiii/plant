import { getDictionary } from '@/dictionaries';
import type { Category } from '@/lib/catalogue';
import type { Locale } from '@/lib/i18n';
import { crumbs } from '@/lib/seo';
import Ar from '../site/Ar';
import World from '../world/World';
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
      <World view={category ?? 'supplies'} alt={title} size="low" d={d.ui}>
        <h1 className="h1">{title}<Ar t={title} lang={lang} /></h1>
        <p className="lead">{s.sub}</p>
      </World>
      <section className="shelf-page">
        <div className="wrap">
          <Shelf lang={lang} category={category} d={{ shop: s, ui: d.ui, cat: { systems: d.cat.systems, categories: d.cat.categories, formats: d.cat.formats, supplies: d.cat.supplies, units: d.cat.units, crops: d.cat.crops }, nav: { chooseSystem: d.nav.chooseSystem, browseAll: d.nav.browseAll, contact: d.nav.contact } }} />
        </div>
      </section>
      <section className="section band">
        <div className="wrap">
          <h2 className="h2">{s.whatTitle}<Ar t={s.whatTitle} lang={lang} /></h2>
          <ul className="five">
            {(['pods', 'sponges', 'seeds', 'food', 'baskets'] as const).map((k) => {
              const seeds = k === 'pods' || k === 'seeds';
              const food = k === 'food';
              return (
                <li key={k}>
                  <Pic name={`item/${k}`} alt="" sizes="(min-width: 1024px) 18vw, 45vw" />
                  <h3 className="h4">{k === 'baskets' ? d.cat.supplies['BASKET-3'] : d.cat.formats[k]}</h3>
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
