import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { arabicFor } from '@/lib/arabic';
import { tabletop, visible } from '@/lib/catalogue';
import type { Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';
import EnquiryForm from '@/components/forms/EnquiryForm';
import Selector from '@/components/shop/Selector';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'gifting', 'gifting');
}

export default async function Gifting({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const g = d.gifting;
  return (
    <>
      <section className="ghead">
        <div className="wrap grid">
          <h1 className="h1">{g.title}<Ar t={g.title} lang={lang} /></h1>
          <div className="ghead-side">
            <p className="lead">{g.sub}</p>
            <div className="acts">
              <a className="btn" href="#choose">{g.one}</a>
              <a className="link" href="#company">{g.many}</a>
            </div>
          </div>
        </div>
        <figure className="ghead-pic"><Pic name="gift/row" alt={d.nav.gifting} sizes="(min-width: 700px) 100vw, 170vw" priority /></figure>
      </section>

      <Selector gift lang={lang} d={{ selector: d.selector, plants: d.cat.plants, casings: d.cat.casings, finishes: d.cat.finishes, ui: d.ui, title: g.one, body: d.home.choose.body, ar: lang === 'en' ? arabicFor(g.one) : undefined, pets: d.cat.pets }} />

      <section className="section band">
        <div className="wrap grid">
          <div className="side-l">
            <h2 className="h3">{g.receiveTitle}<Ar t={g.receiveTitle} lang={lang} /></h2>
            <ul className="lines">
              {visible(tabletop.contents) && tabletop.contents.value!.map((k) => <li key={k}>{d.cat.contents[k]}</li>)}
            </ul>
            <h2 className="h3 gap">{g.extrasTitle}<Ar t={g.extrasTitle} lang={lang} /></h2>
            <p>{g.extrasBody}</p>
          </div>
          <div className="wide-r">
            <h2 className="h3">{g.doTitle}<Ar t={g.doTitle} lang={lang} /></h2>
            <ol className="strip">
              {g.doSteps.map((s, i) => (
                <li key={s}>
                  <Pic name={['guide/tabletop-1', 'care/2', 'care/3'][i]} alt="" sizes="(min-width: 700px) 22vw, 90vw" />
                  <p>{s}</p>
                </li>
              ))}
            </ol>
            <p className="note-r">{d.ui.render}</p>
          </div>
        </div>
      </section>

      <section className="section on-moss" id="company">
        <div className="wrap grid">
          <div className="form-l">
            <h2 className="h2">{g.formTitle}<Ar t={g.formTitle} lang={lang} /></h2>
            <p className="lead">{g.formBody}</p>
          </div>
          <div className="form-r">
            <EnquiryForm lang={lang} kind="corporate" d={d.form} words={{ optional: d.ui.optional, regions: d.cat.regions, systems: d.cat.systems }} submit={d.farms.quote} />
          </div>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: d.nav.gifting, route: 'gifting' }])} />
    </>
  );
}
