import ArPair from '@/components/ui/ArPair';
import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import { Split } from '@/components/ui/Split';
import { TLink } from '@/components/ui/Transition';
import ProductViewer from '@/components/world/ProductViewer';
import { ContourArt } from '@/components/graphics/Art';
import { TowerSection, EnvArt } from '@/components/graphics/Diagrams';
import { Arrow } from '@/components/graphics/Mark';

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).lang, 'growing');
}


export default async function Growing({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const g = d.growing;
  return (
    <main id="main">
      <section className="page-hero" aria-labelledby="gh">
        <div className="art-bg"><ContourArt seed={31} /></div>
        <div className="wrap split-2">
          <div>
            <p className="eyebrow" data-reveal>{g.hero.label}<ArPair en={g.hero.label} lang={lang} /></p>
            <Split as="h1" text={g.hero.title} className="display xl" lang={lang} chars id="gh" />
            <ArPair en={g.hero.title} lang={lang} className="title-ar page-ar" />
            <p className="lede" data-reveal style={{ ['--d' as string]: '0.4s' }}>{g.hero.sub}</p>
          </div>
          <div className="hero-figure" data-reveal style={{ color: 'var(--gold)', ['--d' as string]: '0.3s' }}>
            <TowerSection />
          </div>
        </div>
      </section>


      <section className="section" aria-labelledby="gv">
        <div className="wrap">
          <div className="split-2" style={{ marginBottom: 48, alignItems: 'end' }}>
            <Split as="h2" text={g.viewer.title} className="h2" lang={lang} id="gv" />
            <p className="body" data-reveal>{g.hero.sub}</p>
          </div>
          <div data-reveal>
            <ProductViewer
              kind="tower"
              label={g.viewer.label}
              title={g.viewer.title}
              hint={d.ui.dragHint}
              note={d.ui.conceptNote}
              dragLabel={d.ui.drag}
              hotspots={g.viewer.hotspots}
              closeLabel={d.ui.close}
            />
          </div>
        </div>
      </section>

      <section className="section theme-light" aria-labelledby="gp">
        <div className="wrap">
          <p className="eyebrow" data-reveal>{g.principles.label}<ArPair en={g.principles.label} lang={lang} /></p>
          <Split as="h2" text={g.principles.title} className="display" lang={lang} id="gp" />
          <div className="feature-grid four" style={{ marginTop: 64 }}>
            {g.principles.items.map((p, i) => (
              <article key={p.k} data-reveal style={{ ['--d' as string]: `${i * 0.08}s` }}>
                <h3 className="h3">{p.k}</h3>
                <p className="body">{p.v}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="ge">
        <div className="wrap">
          <p className="eyebrow" data-reveal>{g.environments.label}<ArPair en={g.environments.label} lang={lang} /></p>
          <Split as="h2" text={g.environments.title} className="h2" lang={lang} id="ge" />
          <div className="env-cards" style={{ marginTop: 56 }}>
            {(['residential', 'commercial'] as const).map((k, i) => (
              <article key={k} className="env-card" data-reveal style={{ ['--d' as string]: `${i * 0.1}s` }} data-cursor="explore">
                <div className="fig"><EnvArt kind={k} /></div>
                <h3 className="display" style={{ fontSize: 'calc(clamp(40px, 5vw, 80px) * var(--display-scale))', marginTop: 12 }}>{g.environments[k].k}</h3>
                <p>{g.environments[k].v}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="gb" style={{ borderTop: '1px solid var(--line)' }}>
        <div className="wrap split-2" style={{ alignItems: 'start' }}>
          <div style={{ position: 'sticky', top: 'calc(var(--header-h) + 40px)' }}>
            <p className="eyebrow" data-reveal>{g.benefits.label}<ArPair en={g.benefits.label} lang={lang} /></p>
            <Split as="h2" text={g.benefits.title} className="display" lang={lang} id="gb" />
          </div>
          <dl className="points" style={{ marginTop: 0 }}>
            {g.benefits.items.map((b, i) => (
              <div key={b.k} data-reveal style={{ paddingBlock: 36 }}>
                <div>
                  <dt>{b.k}</dt>
                  <dd>{b.v}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section" aria-labelledby="gc">
        <div className="wrap cta-block">
          <Split as="h2" text={g.cta.title} className="display" lang={lang} id="gc" />
          <p className="lede" data-reveal>{g.cta.body}</p>
          <div data-reveal>
            <TLink href={`${href(lang, 'contact')}?interest=growing`} className="btn" label={d.nav.contact} data-magnetic>
              {d.ui.enquire}
              <Arrow />
            </TLink>
          </div>
        </div>
      </section>
    </main>
  );
}
