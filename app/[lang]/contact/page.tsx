import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import type { Locale } from '@/lib/i18n';
import { crumbs, pageMetadata } from '@/lib/seo';
import Head from '@/components/site/Head';
import Json from '@/components/site/Json';
import Topics from '@/components/site/Topics';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'contact', 'contact');
}

export default async function Contact({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  return (
    <section className="contact-page">
      <Head lang={lang} title={d.contact.title} sub={d.contact.sub} />
      <div className="wrap">
        <Topics lang={lang} d={{ contact: d.contact, form: d.form, words: { optional: d.ui.optional, regions: d.cat.regions, systems: d.cat.systems } }} />
      </div>
      <Json data={crumbs(lang, [{ name: d.nav.contact, route: 'contact' }])} />
    </section>
  );
}
