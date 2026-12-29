import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'about', 'about');
}

export default async function About({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const a = d.about;
  return (
    <>
      <section className="abt">
        <figure className="abt-pic"><Pic name="hero/close" tall="hero/close-port" alt="" sizes="(min-width: 1024px) 110vw, 180vw" tallSizes="100vw" priority /></figure>
        <div className="wrap grid">
          <div className="abt-text">
            <h1 className="h1">{a.title}<Ar t={a.title} lang={lang} /></h1>
            <p className="lead">{a.lead}</p>
            <p className="lead">{a.body}</p>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <h2 className="h2 abt-h">{a.stateTitle}<Ar t={a.stateTitle} lang={lang} /></h2>
          <dl className="state">
            {a.state.map((s, i) => (
              <div key={s.k} className="grid">
                <dt className="h3"><span className={`st ${['st-yes', 'st-plan', ''][i]}`}>{s.k}</span></dt>
                <dd className="lead">{s.v}</dd>
              </div>
            ))}
          </dl>
          <p className="h3 abt-why">{a.why}</p>
          <p className="acts end-acts">
            <Link className="btn" href={href(lang, 'contact')}>{d.nav.contact}</Link>
            <Link className="link" href={href(lang, 'shop-information')}>{d.nav.shopInfo}</Link>
          </p>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: d.nav.about, route: 'about' }])} />
    </>
  );
}
