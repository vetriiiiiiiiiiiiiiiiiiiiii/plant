import { arabicFor } from '@/lib/arabic';
import ArPair from '@/components/ui/ArPair';
import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import { demoVideo } from '@/lib/media';
import Stage from '@/components/world/Stage';
import HomeScroll from '@/components/world/HomeScroll';
import { Split } from '@/components/ui/Split';
import { TLink } from '@/components/ui/Transition';
import Ecosystem from '@/components/ui/Ecosystem';
import VideoPlayer from '@/components/ui/VideoPlayer';
import { Arrow } from '@/components/graphics/Mark';
import Stills from '@/components/ui/Stills';

const HOME_STILLS = [
  { src: '/media/stills/navigation.jpg', t: 54 },
  { src: '/media/stills/detection.jpg', t: 78, h: 440 },
  { src: '/media/stills/mist-spray.jpg', t: 114, h: 430 },
  { src: '/media/stills/blade-weeder.jpg', t: 177 },
  { src: '/media/stills/under-canopy.jpg', t: 222 },
  { src: '/media/stills/cutting.jpg', t: 246 },
];

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).lang, 'home');
}

export default async function Home({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const film = demoVideo();
  const h = d.home;
  return (
    <>
      <Stage note={d.ui.staticNote} />
      <HomeScroll />
      <main id="main">
        {/* 00 — Hero */}
        <section className="hero" data-chapter="0" data-trail aria-labelledby="hero-title">
          <div className="wrap">
            <p className="eyebrow" data-reveal>{h.hero.eyebrow}<ArPair en={h.hero.eyebrow} lang={lang} /></p>
            {lang === 'en' && arabicFor(h.hero.line1) && (
              <p className="hero-ar" lang="ar" dir="rtl" aria-hidden="true">
                <span>{arabicFor(h.hero.line1)}</span> <span>{arabicFor(h.hero.line2)}</span>
              </p>
            )}
            <h1 id="hero-title" className="display xl hero-title" style={{ marginTop: 28 }}>
              <Split text={h.hero.line1} chars lang={lang} as="span" className="hero-l1" />
              <br />
              <em>
                <Split text={h.hero.line2} chars lang={lang} as="span" delay={0.35} />
              </em>
            </h1>
            <div className="hero-foot">
              <p className="lede" data-reveal style={{ ['--d' as string]: '0.6s' }}>{h.hero.sub}</p>
              <div style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }} data-reveal>
                <a href="#manifesto" className="btn ghost" data-magnetic>
                  {h.hero.cta}
                  <Arrow />
                </a>
                <span className="scroll-cue mono" aria-hidden="true">
                  <span className="stem" />
                  {d.ui.scroll}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 01 — Manifesto */}
        <section id="manifesto" className="chapter section" data-chapter="1" aria-labelledby="manifesto-label">
          <div className="wrap">
            <p id="manifesto-label" className="eyebrow" data-reveal>{h.manifesto.label}<ArPair en={h.manifesto.label} lang={lang} /></p>
            <Split as="p" text={h.manifesto.text} className="manifesto-text" lang={lang} />
            {h.manifesto.sign && <p className="mono gold" style={{ marginTop: 40 }} data-reveal>{h.manifesto.sign}</p>}
          </div>
        </section>

        {/* 02 — Transformation */}
        <section className="chapter section" data-chapter="2" aria-labelledby="t-title">
          <div className="wrap">
            <div className="panel" style={{ maxWidth: 560 }} data-reveal>
              <p className="eyebrow">{h.transformation.label}<ArPair en={h.transformation.label} lang={lang} /></p>
              <h2 id="t-title" className="h2" style={{ marginTop: 20 }}>{h.transformation.title}</h2>
              <ArPair en={h.transformation.title} lang={lang} className="title-ar" />
              <p className="body" style={{ marginTop: 20 }}>{h.transformation.body}</p>
              <dl className="points">
                {h.transformation.points.map((p) => (
                  <div key={p.k}>
                    <div>
                      <dt>{p.k}</dt>
                      <dd>{p.v}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* 03 — Smart growing */}
        <section className="chapter section" data-chapter="3" aria-labelledby="g-title">
          <div className="wrap">
            <div className="panel" style={{ maxWidth: 520 }} data-reveal>
              <p className="eyebrow">{h.growing.label}<ArPair en={h.growing.label} lang={lang} /></p>
              <h2 id="g-title" className="h2" style={{ marginTop: 20 }}>{h.growing.title}</h2>
              <ArPair en={h.growing.title} lang={lang} className="title-ar" />
              <p className="body" style={{ marginTop: 20 }}>{h.growing.body}</p>
              <TLink href={href(lang, 'growing')} className="btn" style={{ marginTop: 32 }} label={d.nav.growing} data-magnetic>
                {h.growing.cta}
                <Arrow />
              </TLink>
            </div>
          </div>
        </section>

        {/* 04 — Robotics (tall: the rover crosses the field) */}
        <section className="chapter tall section" data-chapter="4" aria-labelledby="r-title" style={{ minHeight: '190vh', paddingBlock: 0 }}>
          <div className="sticky">
            <div className="wrap" style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <div className="panel" style={{ maxWidth: 480 }} data-reveal>
                <p className="eyebrow">{h.robotics.label}<ArPair en={h.robotics.label} lang={lang} /></p>
                <h2 id="r-title" className="h2" style={{ marginTop: 20 }}>{h.robotics.title}</h2>
                <ArPair en={h.robotics.title} lang={lang} className="title-ar" />
                <p className="body" style={{ marginTop: 20 }}>{h.robotics.body}</p>
                <TLink href={href(lang, 'robotics')} className="btn" style={{ marginTop: 32 }} label={d.nav.robotics} data-magnetic>
                  {h.robotics.cta}
                  <Arrow />
                </TLink>
              </div>
            </div>
          </div>
        </section>

        {/* 05 — Ecosystem */}
        <section className="section veil-section" data-chapter="5" aria-labelledby="e-title">
          <div className="wrap">
            <p className="eyebrow" data-reveal>{h.showcase.label}<ArPair en={h.showcase.label} lang={lang} /></p>
            <Split as="h2" text={h.showcase.title} className="h2" lang={lang} id="e-title" />
            <p className="body" style={{ marginTop: 20 }} data-reveal>{h.showcase.intro}</p>
            <div style={{ marginTop: 48 }} data-reveal>
              <Ecosystem steps={h.showcase.steps} indoorLabel={h.showcase.indoorLabel} fieldLabel={h.showcase.fieldLabel} title={h.showcase.title} />
            </div>
          </div>
        </section>

        {/* 06 — Film */}
        <section className="section veil-section solid" data-chapter="5.3" aria-labelledby="f-title">
          <div className="wrap">
            <div className="split-2" style={{ alignItems: 'end', marginBottom: 48 }}>
              <div>
                <p className="eyebrow" data-reveal>{h.film.label}<ArPair en={h.film.label} lang={lang} /></p>
                <Split as="h2" text={h.film.title} className="display" lang={lang} id="f-title" />
              </div>
              <p className="body" data-reveal>{h.film.body}</p>
            </div>
            <div data-reveal>
              <VideoPlayer d={d.video} playLabel={d.ui.play} available={film.available} poster={film.poster} />
            </div>
          </div>
        </section>

        {/* 07 — Applications */}
        <section className="section veil-section solid" data-chapter="5.6" aria-labelledby="a-title">
          <div className="wrap">
            <div className="split-2" style={{ alignItems: 'end', marginBottom: 56 }}>
              <div>
                <p className="eyebrow" data-reveal>{h.applications.label}<ArPair en={h.applications.label} lang={lang} /></p>
                <Split as="h2" text={h.applications.title} className="h2" lang={lang} id="a-title" />
              </div>
              <div style={{ justifySelf: 'end' }} data-reveal>
                <TLink href={href(lang, 'applications')} className="btn ghost" label={d.nav.applications} data-magnetic>
                  {h.applications.cta}
                  <Arrow />
                </TLink>
              </div>
            </div>
            <ul className="apps-index">
              {d.applications.items.map((a, i) => (
                <li key={a.k} data-reveal style={{ ['--d' as string]: `${i * 0.05}s` }}>
                  <TLink href={href(lang, 'applications')} className="apps-row" label={d.nav.applications} data-cursor="label" data-cursor-label={d.ui.view}>
                    <span>
                      <span className="h3" style={{ display: 'inline-block' }}>{a.k}</span>
                      <span className="body" style={{ display: 'block', marginTop: 6, fontSize: 15 }}>{a.v}</span>
                    </span>
                    <Arrow />
                  </TLink>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 08 — Philosophy */}
        <section className="section dawn-veil" data-chapter="6" aria-labelledby="p-title">
          <div className="wrap">
            <p className="eyebrow" data-reveal>{h.philosophy.label}<ArPair en={h.philosophy.label} lang={lang} /></p>
            <Split as="h2" text={h.philosophy.title} className="display" lang={lang} id="p-title" />
            <Stills playLabel={d.video.play} items={h.philosophy.items.map((it, i) => ({ ...HOME_STILLS[i], ...it }))} />
          </div>
        </section>

        {/* 09 — Partnership */}
        <section className="section dawn-veil-bottom" data-chapter="6" aria-labelledby="c-title" style={{ paddingBottom: '22vh' }}>
          <div className="wrap cta-block">
            <p className="eyebrow" data-reveal>{h.cta.label}<ArPair en={h.cta.label} lang={lang} /></p>
            <Split as="h2" text={h.cta.title} className="display" lang={lang} id="c-title" />
            <p className="lede" data-reveal>{h.cta.body}</p>
            <div data-reveal>
              <TLink href={href(lang, 'contact')} className="btn" label={d.nav.contact} data-magnetic>
                {d.ui.enquire}
                <Arrow />
              </TLink>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
