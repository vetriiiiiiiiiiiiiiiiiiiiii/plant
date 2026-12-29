import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { crumbs, faqData, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Faq from '@/components/site/Faq';
import Head from '@/components/site/Head';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';
import EnquiryForm from '@/components/forms/EnquiryForm';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'support', 'support');
}

export default async function Support({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const s = d.support;
  return (
    <>
      <Head lang={lang} title={s.title} sub={s.sub} />
      <section className="wrap grid guides" aria-label={s.guidesTitle}>
        {([['tabletop', 'care/2', s.tabletopTitle, s.tabletopSub], ['gardens', 'guide/gardens-3', s.gardensTitle, s.gardensSub]] as const).map(([k, pic, t, b]) => (
          <Link key={k} href={href(lang, `support/${k}`)}>
            <Pic name={pic} alt="" sizes="(min-width: 700px) 46vw, 100vw" priority />
            <span className="h3">{t}</span>
            <span className="muted">{b}</span>
          </Link>
        ))}
      </section>
      <section className="section">
        <div className="wrap grid">
          <h2 className="h2 half">{s.faqTitle}<Ar t={s.faqTitle} lang={lang} /></h2>
          <div className="faq-col"><Faq items={d.faqs} /></div>
        </div>
      </section>
      <section className="section band" id="ask">
        <div className="wrap grid">
          <div className="form-l">
            <h2 className="h2">{s.formTitle}<Ar t={s.formTitle} lang={lang} /></h2>
            <p className="lead">{s.formBody}</p>
            <p className="link-row"><Link className="link" href={href(lang, 'supplies')}>{s.toSupplies}</Link></p>
          </div>
          <div className="form-r">
            <EnquiryForm lang={lang} kind="support" d={d.form} words={{ optional: d.ui.optional, regions: d.cat.regions, systems: d.cat.systems }} />
          </div>
        </div>
      </section>
      <Json data={faqData(d.faqs)} />
      <Json data={crumbs(lang, [{ name: s.title, route: 'support' }])} />
    </>
  );
}
