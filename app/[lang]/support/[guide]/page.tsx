import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Head from '@/components/site/Head';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';

type Guide = 'tabletop' | 'gardens';
type P = { params: Promise<{ lang: Locale; guide: Guide }> };
export const generateStaticParams = () => [{ guide: 'tabletop' }, { guide: 'gardens' }];
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, guide } = await params;
  return pageMetadata(lang, guide === 'tabletop' ? 'guideTabletop' : 'guideGardens', `support/${guide}`);
}
const PICS: Record<Guide, string[]> = {
  tabletop: ['guide/tabletop-1', 'guide/tabletop-2', 'care/1', 'care/2', 'care/3'],
  gardens: ['guide/gardens-1', 'guide/gardens-2', 'guide/gardens-3', 'guide/gardens-4', 'guide/gardens-5'],
};

export default async function GuidePage({ params }: P) {
  const { lang, guide } = await params;
  if (!(guide in PICS)) notFound();
  const d = getDictionary(lang);
  const s = d.support;
  const tab = guide === 'tabletop';
  const other = tab ? 'gardens' : 'tabletop';
  return (
    <>
      <Head lang={lang} title={tab ? s.tabletopTitle : s.gardensTitle} sub={tab ? s.tabletopSub : s.gardensSub} />
      <div className="wrap">
        <ol className="guide">
          {s[guide].map((x, i) => (
            <li key={x.k}>
              <Pic name={PICS[guide][i]} alt={x.k} sizes="(min-width: 1024px) 48vw, 100vw" priority={i === 0} />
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
            {tab ? (
              <>
                <h2 className="h2">{s.careTitle}<Ar t={s.careTitle} lang={lang} /></h2>
                <ul className="things things-s">{s.care.map((x) => <li key={x} className="lead">{x}</li>)}</ul>
              </>
            ) : (
              <>
                <h2 className="h2">{d.garden.journeyTitle}<Ar t={d.garden.journeyTitle} lang={lang} /></h2>
                <p className="lead">{d.garden.journeyNote}</p>
              </>
            )}
          </div>
          <div className="side">
            <h2 className="h4">{s.next}</h2>
            <ul className="lines">
              <li><Link href={href(lang, 'supplies') + (tab ? '?for=tabletop' : '')}>{s.toSupplies}</Link></li>
              <li><Link href={href(lang, `support/${other}`)}>{other === 'tabletop' ? s.tabletopTitle : s.gardensTitle}</Link></li>
              <li><Link href={`${href(lang, 'support')}#ask`}>{s.formTitle}</Link></li>
            </ul>
          </div>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: s.title, route: 'support' }, { name: tab ? s.tabletopTitle : s.gardensTitle, route: `support/${guide}` }])} />
    </>
  );
}
