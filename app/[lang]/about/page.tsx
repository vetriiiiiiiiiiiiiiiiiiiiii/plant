import ArPair from '@/components/ui/ArPair';
import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import { Split } from '@/components/ui/Split';
import { TLink } from '@/components/ui/Transition';
import { DuneArt } from '@/components/graphics/Art';
import { Arrow } from '@/components/graphics/Mark';

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).lang, 'about');
}


export default async function About({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const a = d.about;
  return (
    <main id="main">
      <section className="page-hero" aria-labelledby="abh" style={{ minHeight: '100svh' }}>
        <div className="art-bg"><DuneArt seed={9} /></div>
        <div className="wrap">
          <p className="eyebrow" data-reveal>{a.hero.label}<ArPair en={a.hero.label} lang={lang} /></p>
          <Split as="h1" text={a.hero.title} className="display xl" lang={lang} id="abh" />
          <ArPair en={a.hero.title} lang={lang} className="title-ar page-ar" />
          <p className="lede" data-reveal style={{ ['--d' as string]: '0.4s' }}>{a.hero.sub}</p>
        </div>
      </section>
      <section className="section" aria-label={a.hero.label}>
        <div className="wrap">
          <ol className="about-list">
            {a.sections.map((s, i) => (
              <li key={s.k} data-reveal>
                <div>
                  <div>
                    <h2 className="h2" style={{ marginTop: 10, fontSize: 'calc(clamp(30px, 3.4vw, 56px) * var(--display-scale))' }}>{s.k}</h2>
                    <ArPair en={s.k} lang={lang} className="title-ar" />
                  </div>
                </div>
                <p className="lede" style={{ maxWidth: '34ch', color: 'var(--fg)' }}>{s.v}</p>
              </li>
            ))}
          </ol>
          <p className="mono" style={{ color: 'var(--fg-faint)', marginTop: 40 }}>{a.note}</p>
        </div>
      </section>
      <section className="section theme-light" aria-labelledby="abc">
        <div className="wrap cta-block">
          <Split as="h2" text={d.home.cta.title} className="display" lang={lang} id="abc" />
          <p className="lede" data-reveal>{d.home.cta.body}</p>
          <div data-reveal>
            <TLink href={href(lang, 'contact')} className="btn dark" label={d.nav.contact} data-magnetic>
              {d.ui.enquire}
              <Arrow />
            </TLink>
          </div>
        </div>
      </section>
    </main>
  );
}
