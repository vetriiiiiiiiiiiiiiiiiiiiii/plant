import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/dictionaries';
import { SYSTEMS, isSystem, type System } from '@/lib/catalogue';
import { href, type Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Head from '@/components/site/Head';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';

type P = { params: Promise<{ lang: Locale; guide: System }> };
export const generateStaticParams = () => SYSTEMS.map((guide) => ({ guide }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, guide } = await params;
  if (!isSystem(guide)) notFound();
  return pageMetadata(lang, guide === 'c03' ? 'guideC03' : 'guideC08', `support/${guide}`);
}

export default async function GuidePage({ params }: P) {
  const { lang, guide } = await params;
  if (!isSystem(guide)) notFound();
  const d = getDictionary(lang);
  const s = d.support;
  const title = { c03: s.c03Title, c08: s.c08Title }, sub = { c03: s.c03Sub, c08: s.c08Sub };
  const other = guide === 'c03' ? 'c08' : 'c03';
  return (
    <>
      <Head lang={lang} title={title[guide]} sub={sub[guide]} view={guide === 'c03' ? 'support' : 'about'} />
      <div className="wrap">
        <ol className="guide">
          {s[guide].map((x, i) => (
            <li key={x.k}>
              <Pic name={`guide/${guide}-${i + 1}`} alt={x.k} sizes="(min-width: 1024px) 48vw, 100vw" />
              <div>
                <h2 className="h3"><span className="num guide-n">{i + 1}</span>{x.k}<Ar t={x.k} lang={lang} /></h2>
                <p>{x.v}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="note-r">{d.ui.render}. {s.draft}</p>
      </div>
      <section className="section band">
        <div className="wrap grid">
          <div className="half">
            <h2 className="h2">{s.careTitle}<Ar t={s.careTitle} lang={lang} /></h2>
            <ul className="things things-s">{s.care.map((x) => <li key={x} className="lead">{x}</li>)}</ul>
          </div>
          <div className="side">
            <h2 className="h4">{s.next}</h2>
            <ul className="lines">
              <li><Link href={`${href(lang, 'supplies')}?for=${guide}`}>{s.toSupplies}</Link></li>
              <li><Link href={href(lang, `support/${other}`)}>{title[other]}</Link></li>
              <li><Link href={`${href(lang, 'support')}#ask`}>{s.formTitle}</Link></li>
            </ul>
          </div>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: s.title, route: 'support' }, { name: title[guide], route: `support/${guide}` }])} />
    </>
  );
}
