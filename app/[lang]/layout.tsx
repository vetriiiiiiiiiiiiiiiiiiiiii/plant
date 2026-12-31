import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { notFound } from 'next/navigation';
import { getDictionary } from '@/dictionaries';
import { isLocale, locales, localeMeta, siteUrl, type Locale } from '@/lib/i18n';
import { decideMotion } from '@/lib/motion';
import { SITE } from '@/lib/site';
import Header from '@/components/site/Header';
import Footer from '@/components/site/Footer';
import Transit from '@/components/site/Transit';
import Review from '@/components/site/Review';
import RoverCursor from '@/components/farm/RoverCursor';
import '@/styles/fonts.css';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/site.css';
import '@/styles/home.css';
import '@/styles/shop.css';
import '@/styles/pages.css';
import '@/styles/world.css';
import '@/styles/transit.css';

/** The fonts each language shows first. The browser finds the others itself (styles/fonts.css). */
const firstFonts: Record<Locale, string[]> = {
  en: ['kufam-latin', 'plex-latin'],
  ar: ['kufam-arabic', 'plex-arabic-400'],
  ur: ['nastaliq'],
};

export const viewport: Viewport = { themeColor: '#f3f4ee', width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export const generateStaticParams = () => locales.map((lang) => ({ lang }));

/** After a language change, open the page where the reader was. */
const place = `(function(){try{var k='mt-place',p=JSON.parse(sessionStorage.getItem(k)||'null');if(!p)return;sessionStorage.removeItem(k);var y=-1,go=function(){if(y>=0&&Math.abs(scrollY-y)>2)return;var e=document.querySelectorAll('main > *')[p.i];if(!e)return;var r=e.getBoundingClientRect();scrollTo({top:r.top+scrollY+p.at*r.height-120,behavior:'instant'});y=scrollY};history.scrollRestoration='manual';go();if(document.fonts)document.fonts.ready.then(go);addEventListener('load',function(){go();history.scrollRestoration='auto'},{once:true})}catch(e){}})()`;

export default async function LangLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDictionary(lang);
  const meta = localeMeta[lang];
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: d.meta.siteName,
    url: `${siteUrl}/${lang}`,
    logo: `${siteUrl}/media/brand/icon-512.png`,
    description: d.meta.home.description,
    areaServed: { '@type': 'Country', name: 'Oman' },
  };
  return (
    <html lang={meta.htmlLang} dir={meta.dir} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(${decideMotion.toString()})()` }} />
        {firstFonts[lang].map((f) => (
          <link key={f} rel="preload" href={`/fonts/v1/${f}.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
        ))}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      </head>
      <body>
        <a className="skip" href="#main">{d.ui.skip}</a>
        <Header lang={lang} d={{ nav: d.nav, ui: d.ui, systems: d.cat.systems, categories: d.cat.categories, brand: d.meta.siteName }} />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer lang={lang} d={d} />
        <Transit />
        {SITE.roverCursor !== 'off' && <RoverCursor />}
        {SITE.reviewTools && <Review />}
        <script dangerouslySetInnerHTML={{ __html: place }} />
      </body>
    </html>
  );
}
