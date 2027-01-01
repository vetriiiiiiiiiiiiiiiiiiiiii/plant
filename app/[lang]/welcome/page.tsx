import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';
import Ar from '@/components/site/Ar';
import Pic from '@/components/site/Pic';
import World from '@/components/world/World';
import '@/styles/welcome.css';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'welcome', 'welcome');
}

const GO = ['c03', 'c08', 'farms'] as const;

/** The green front page. The bare address opens it (middleware.ts); it leads into the homepage and the three journeys. */
export default async function Welcome({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const w = d.welcome;
  return (
    <div className="wel">
      <World view="welcome" alt={`${d.cat.systems.c03}, ${d.cat.systems.c08}`} night d={d.ui}>
        <h1 className="h1 wel-h">
          {w.l1} <span>{w.l2}</span>
          <Ar t={`${w.l1} ${w.l2}`} ar="خُضرة من زرع يدك." lang={lang} />
        </h1>
        <p className="lead">{w.sub}</p>
        <p className="acts">
          <Link className="btn wel-btn" href={href(lang)}>{w.enter}</Link>
          <a className="link" href="#where">{w.look}</a>
        </p>
      </World>

      {/* the word on the wall, explained; on a phone it is seen here for the first time */}
      <section className="wel-name">
        <div className="wrap">
          <div className="wel-word" role="img" lang="ar" aria-label="مزرعة" />
          <p className="h2">{w.name}</p>
        </div>
      </section>

      <section className="wel-where" id="where">
        <div className="wrap">
          <h2 className="h2">{w.title}<Ar t={w.title} lang={lang} /></h2>
          <ul className="wel-ways">
            {GO.map((k, i) => (
              <li key={k}>
                <Link href={href(lang, k)}>
                  <span className="wel-leaf">
                    {k === 'farms' ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src="/media/stills/boom-spray.jpg" width={1024} height={450} alt="" loading="lazy" />
                    ) : (
                      <Pic name={k === 'c03' ? 'photo/c03-stone' : 'photo/c08-black'} alt="" sizes="(min-width: 1024px) 30vw, 92vw" />
                    )}
                  </span>
                  <b className="h3">{w.ways[i].t}</b>
                  <span>{w.ways[i].p}</span>
                  <span className="wel-go">{d.nav[k]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wel-gift">
        <picture>
          <source type="image/avif" srcSet={`${SITE.world}/gifting-end-wide-1300.avif 1300w, ${SITE.world}/gifting-end-wide-2600.avif 2600w`} sizes="(min-width: 64em) 130vw, 240vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${SITE.world}/gifting-end-wide-1300.webp`} width={2600} height={1000} alt="" loading="lazy" />
        </picture>
        <div className="wel-gift-in">
          <h2 className="h1">{w.gift}<Ar t={w.gift} lang={lang} /></h2>
          <p className="lead">{w.giftBody}</p>
          <p className="acts">
            <Link className="btn wel-btn" href={href(lang, 'gifting')}>{d.gifting.one}</Link>
            <Link className="link" href={href(lang, 'gifting#company')}>{d.gifting.many}</Link>
          </p>
        </div>
      </section>

      <section className="wel-band">
        {/* the channels of the logo, running the width of the page */}
        <svg className="wel-lines" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <path key={i} pathLength={1} d={`M-20 ${300 + i * 40}H${620 + i * 24}C${800 + i * 14} ${300 + i * 40} ${800 + i * 14} ${120 + i * 40} ${980 + i * 8} ${120 + i * 40}H1620`} />
          ))}
          <circle cx="1110" cy="120" r="15" /><circle cx="440" cy="380" r="15" />
        </svg>
        <div className="wrap">
          <h2 className="h1">{w.band}<Ar t={w.band} lang={lang} /></h2>
          <p className="lead">{w.body}</p>
          <p className="acts">
            <Link className="btn wel-btn" href={href(lang)}>{w.enter}</Link>
            <Link className="link" href={href(lang, 'supplies')}>{d.nav.supplies}</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
