import ArPair from '@/components/ui/ArPair';
import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import { Split } from '@/components/ui/Split';
import { TLink } from '@/components/ui/Transition';
import AppsExplorer from '@/components/ui/AppsExplorer';
import { ContourArt } from '@/components/graphics/Art';
import { Arrow } from '@/components/graphics/Mark';

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).lang, 'applications');
}

export default async function Applications({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const a = d.applications;
  return (
    <main id="main">
      <section className="page-hero" aria-labelledby="ah" style={{ minHeight: '80svh' }}>
        <div className="art-bg"><ContourArt seed={77} /></div>
        <div className="wrap">
          <p className="eyebrow" data-reveal>{a.label}<ArPair en={a.label} lang={lang} /></p>
          <Split as="h1" text={a.title} className="display" lang={lang} id="ah" />
          <ArPair en={a.title} lang={lang} className="title-ar page-ar" />
          <p className="lede" data-reveal style={{ ['--d' as string]: '0.4s' }}>{a.sub}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40 }} aria-label={a.label}>
        <div className="wrap" data-reveal>
          <AppsExplorer items={a.items} systemsLabel={a.systemsLabel} tags={{ growing: a.growingTag, robotics: a.roboticsTag }} />
        </div>
      </section>
      <section className="section theme-light" aria-labelledby="acta">
        <div className="wrap cta-block">
          <Split as="h2" text={a.ctaTitle} className="display" lang={lang} id="acta" />
          <p className="lede" data-reveal>{a.ctaBody}</p>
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
