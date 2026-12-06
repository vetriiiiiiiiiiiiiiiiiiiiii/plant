import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { notFound } from 'next/navigation';
import { Archivo, Kufam, Aref_Ruqaa, IBM_Plex_Sans, IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from 'next/font/google';
import { isLocale, locales, localeMeta, siteUrl } from '@/lib/i18n';
import { getDictionary } from '@/dictionaries';
import Shell from '@/components/ui/Shell';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import '@/styles/globals.css';

const ruqaa = Aref_Ruqaa({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-ruqaa', display: 'swap' });
const kufam = Kufam({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-kufam', display: 'swap' });
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
const plexSans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plexsans', display: 'swap' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-plexmono', display: 'swap' });
const plexAr = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600'], variable: '--font-plexar', display: 'swap', preload: false });
const naskh = Noto_Naskh_Arabic({ subsets: ['arabic'], variable: '--font-naskh', display: 'swap', preload: false });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ['arabic'], weight: ['400', '500'], variable: '--font-nastaliq', display: 'swap', preload: false });

export const viewport: Viewport = { themeColor: '#0c0b09', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const dynamicParams = false;

const boot = `(function(){var d=document.documentElement;d.classList.add('js');try{if(sessionStorage.getItem('mt-intro'))d.classList.add('no-loader')}catch(e){}if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('no-loader')})();`;

export default async function LangLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDictionary(lang);
  const meta = localeMeta[lang];
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Project MT',
    url: `${siteUrl}/${lang}`,
    description: d.meta.home.description,
    areaServed: { '@type': 'Country', name: 'United Arab Emirates' },
    knowsAbout: ['Smart growing systems', 'Hydroponics', 'Vertical farming', 'Agricultural robotics', 'Computer vision'],
  };
  return (
    <html lang={meta.htmlLang} dir={meta.dir} className={`${ruqaa.variable} ${kufam.variable} ${archivo.variable} ${plexSans.variable} ${plexMono.variable} ${plexAr.variable} ${naskh.variable} ${nastaliq.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      </head>
      <body id="top">
        <a className="skip" href="#main">{d.ui.skip}</a>
        <Shell labels={{ explore: d.ui.explore, play: d.ui.play, drag: d.ui.drag, view: d.ui.view }} loading={d.ui.loading}>
          <Header lang={lang} nav={d.nav} ui={d.ui} arNav={lang === 'en' ? getDictionary('ar').nav : undefined} />
          {children}
          <Footer lang={lang} d={d} />
        </Shell>
      </body>
    </html>
  );
}
