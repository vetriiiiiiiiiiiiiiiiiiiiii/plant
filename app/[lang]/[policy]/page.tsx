import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/dictionaries';
import { POLICIES, href, type Locale, type Policy } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Head from '@/components/site/Head';
import Json from '@/components/site/Json';

type P = { params: Promise<{ lang: Locale; policy: Policy }> };
export const generateStaticParams = () => POLICIES.map((policy) => ({ policy }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, policy } = await params;
  if (!POLICIES.includes(policy)) notFound();
  return pageMetadata(lang, policy, policy);
}

export default async function PolicyPage({ params }: P) {
  const { lang, policy } = await params;
  if (!POLICIES.includes(policy)) notFound();
  const d = getDictionary(lang);
  const info = d.policies['shop-information'];
  const p = d.policies[policy];
  return (
    <article className="policy">
      <Head lang={lang} title={p.title} sub={policy === 'shop-information' ? info.intro : undefined} />
      <div className="wrap">
        <p className="note-line policy-draft">{d.policy.draft}</p>
        {policy === 'shop-information' ? (
          <dl className="policy-rows">
            {info.rows.map((r) => (
              <div key={r.k} className="grid">
                <dt className="h4">{r.k}</dt>
                <dd>{r.v ? <Link className="link" href={href(lang, r.href)}>{r.v}</Link> : <span className="st">{d.policy.toAdd}</span>}</dd>
              </div>
            ))}
          </dl>
        ) : (
          (p as { sections: { h: string; p: string[] }[] }).sections.map((s) => (
            <section key={s.h} className="grid policy-s">
              <h2 className="h4">{s.h}</h2>
              <div>{s.p.map((x) => <p key={x}>{x}</p>)}</div>
            </section>
          ))
        )}
        <p className="link-row policy-more">
          {POLICIES.filter((x) => x !== policy).map((x) => <Link key={x} className="link" href={href(lang, x)}>{d.policies[x].title}</Link>)}
          <Link className="link" href={href(lang, 'contact')}>{d.nav.contact}</Link>
        </p>
      </div>
      <Json data={crumbs(lang, [{ name: p.title, route: policy }])} />
    </article>
  );
}
