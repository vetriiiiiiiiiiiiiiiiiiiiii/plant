import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { arabicFor } from '@/lib/arabic';
import type { Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import World from '@/components/world/World';
import Ar from '@/components/site/Ar';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';
import EnquiryForm from '@/components/forms/EnquiryForm';
import Chooser from '@/components/shop/Chooser';
import { Contents } from '@/components/shop/ProductPage';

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
      <World view="gifting" alt={d.nav.gifting} d={d.ui}>
        <h1 className="h1">{g.title}<Ar t={g.title} lang={lang} /></h1>
        <p className="lead">{g.sub}</p>
        <div className="acts">
          <a className="btn" href="#choose">{g.one}</a>
          <a className="link" href="#company">{g.many}</a>
        </div>
      </World>

      <Chooser gift lang={lang} model="c03" title={g.one} body={d.home.choose.body} ar={lang === 'en' ? arabicFor(g.one) : undefined} d={{ chooser: d.chooser, product: d.product, crops: d.cat.crops, colours: d.cat.colours, systems: d.cat.systems, ui: d.ui }} />

      <section className="section band">
        <div className="wrap grid">
          <div className="side-l">
            <h2 className="h3">{g.receiveTitle}<Ar t={g.receiveTitle} lang={lang} /></h2>
            <Contents lang={lang} model="c03" className="lines" item="" />
            <h2 className="h3 gap">{g.extrasTitle}<Ar t={g.extrasTitle} lang={lang} /></h2>
            <p>{g.extrasBody}</p>
          </div>
          <div className="wide-r">
            <h2 className="h3">{g.doTitle}<Ar t={g.doTitle} lang={lang} /></h2>
            <ol className="strip">
              {g.doSteps.map((s, i) => (
                <li key={s}>
                  <Pic name={['guide/c03-2', 'guide/c03-3', 'guide/c03-4'][i]} alt="" sizes="(min-width: 700px) 22vw, 90vw" />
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
