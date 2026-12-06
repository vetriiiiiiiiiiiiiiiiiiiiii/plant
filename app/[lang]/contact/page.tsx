import ArPair from '@/components/ui/ArPair';
import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import type { Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import { INTERESTS } from '@/lib/enquiry';
import { Split } from '@/components/ui/Split';
import EnquiryForm from '@/components/ui/EnquiryForm';
import { ContourArt } from '@/components/graphics/Art';

export async function generateMetadata({ params }: { params: Promise<{ lang: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).lang, 'contact');
}

export default async function Contact({ params, searchParams }: { params: Promise<{ lang: Locale }>; searchParams: Promise<{ interest?: string }> }) {
  const { lang } = await params;
  const sp = await searchParams;
  const d = getDictionary(lang);
  const c = d.contact;
  const initial = (INTERESTS as readonly string[]).includes(sp.interest ?? '') ? sp.interest : undefined;
  return (
    <main id="main">
      <section className="section contact" style={{ paddingTop: 'calc(var(--header-h) + 10vh)', position: 'relative', overflow: 'hidden' }} aria-labelledby="ch">
        <div className="art-bg" style={{ position: 'absolute', inset: 0, zIndex: -1, opacity: 0.5 }}><ContourArt seed={5} /></div>
        <div className="wrap contact-grid">
          <div className="contact-intro">
            <p className="eyebrow" data-reveal>{c.hero.label}<ArPair en={c.hero.label} lang={lang} /></p>
            <Split as="h1" text={c.hero.title} className="display" lang={lang} id="ch" />
            <ArPair en={c.hero.title} lang={lang} className="title-ar page-ar" />
            <p className="lede" data-reveal style={{ marginTop: 28, ['--d' as string]: '0.3s' }}>{c.hero.sub}</p>
            <dl className="contact-meta" data-reveal>
              <div>
                <dt className="mono">{c.form.interest}</dt>
                <dd>{Object.values(c.form.interests).join(' · ')}</dd>
              </div>
            </dl>
          </div>
          <div className="panel" data-reveal style={{ ['--d' as string]: '0.2s' }}>
            <EnquiryForm f={c.form} lang={lang} initialInterest={initial} />
          </div>
        </div>
      </section>
    </main>
  );
}
