import ArPair from '@/components/ui/ArPair';
import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import { demoVideo } from '@/lib/media';
import { Split } from '@/components/ui/Split';
import { TLink } from '@/components/ui/Transition';
import ProductViewer from '@/components/world/ProductViewer';
import VideoPlayer from '@/components/ui/VideoPlayer';
import HeroVideo from '@/components/ui/HeroVideo';
import { Arrow } from '@/components/graphics/Mark';

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).lang, 'robotics');
}

export default async function Robotics({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const film = demoVideo();
  const r = d.robotics;
  // Real frames from the field footage, one per capability
  const photos = ['navigation', 'detection', 'boom-spray', 'row-weeding', 'lineup', 'dashboard'];
  return (
    <main id="main">
      <section className="page-hero" style={{ minHeight: '100svh' }} aria-labelledby="rh">
        <HeroVideo available={film.loop} />
        <div className="wrap">
          <p className="eyebrow" data-reveal>{r.hero.label}<ArPair en={r.hero.label} lang={lang} /></p>
          <Split as="h1" text={r.hero.title} className="display xl" lang={lang} chars id="rh" />
          <ArPair en={r.hero.title} lang={lang} className="title-ar page-ar" />
          <p className="lede" data-reveal style={{ ['--d' as string]: '0.4s' }}>{r.hero.sub}</p>
        </div>
      </section>

      <section className="section" aria-labelledby="rf">
        <div className="wrap">
          <div className="split-2" style={{ alignItems: 'end', marginBottom: 48 }}>
            <div>
              <p className="eyebrow" data-reveal>{d.home.film.label.replace(/^[^—]*—\s*/, '')}</p>
              <Split as="h2" text={d.home.film.title} className="display" lang={lang} id="rf" />
            </div>
            <p className="body" data-reveal>{d.home.film.body}</p>
          </div>
          <div data-reveal>
            <VideoPlayer d={d.video} playLabel={d.ui.play} available={film.available} poster={film.poster} />
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="rv" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <Split as="h2" text={r.viewer.title} className="h2" lang={lang} id="rv" />
          <div data-reveal style={{ marginTop: 40 }}>
            <ProductViewer
              kind="rover"
              label={r.viewer.label}
              title={r.viewer.title}
              hint={d.ui.dragHint}
              note={d.ui.conceptNote}
              dragLabel={d.ui.drag}
              hotspots={r.viewer.hotspots}
              attachments={r.viewer.attachments}
              attachLabel={r.viewer.attachLabel}
              closeLabel={d.ui.close}
            />
          </div>
        </div>
      </section>

      <section className="section theme-light" aria-labelledby="rc">
        <div className="wrap">
          <p className="eyebrow" data-reveal>{r.capabilities.label}<ArPair en={r.capabilities.label} lang={lang} /></p>
          <Split as="h2" text={r.capabilities.title} className="display" lang={lang} id="rc" />
          <div className="feature-grid" style={{ marginTop: 64 }}>
            {r.capabilities.items.map((c, i) => (
              <article key={c.k} data-reveal style={{ ['--d' as string]: `${(i % 3) * 0.08}s` }}>
                <div className="photo"><img src={`/media/stills/${photos[i]}.jpg`} alt="" loading="lazy" decoding="async" width={1024} height={492} /></div>
                <h3 className="h3">{c.k}</h3>
                <p className="body">{c.v}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="ra">
        <div className="wrap">
          <p className="eyebrow" data-reveal>{r.applications.label}<ArPair en={r.applications.label} lang={lang} /></p>
          <Split as="h2" text={r.applications.title} className="h2" lang={lang} id="ra" />
          <ul className="apps-index" style={{ marginTop: 56 }}>
            {r.applications.items.map((a, i) => (
              <li key={a.k} data-reveal>
                <div className="apps-row">
                  <span>
                    <span className="h3" style={{ display: 'inline-block' }}>{a.k}</span>
                    <span className="body" style={{ display: 'block', marginTop: 6 }}>{a.v}</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="rcta">
        <div className="wrap cta-block">
          <Split as="h2" text={r.cta.title} className="display" lang={lang} id="rcta" />
          <p className="lede" data-reveal>{r.cta.body}</p>
          <div data-reveal>
            <TLink href={`${href(lang, 'contact')}?interest=robotics`} className="btn" label={d.nav.contact} data-magnetic>
              {d.ui.enquire}
              <Arrow />
            </TLink>
          </div>
        </div>
      </section>
    </main>
  );
}
