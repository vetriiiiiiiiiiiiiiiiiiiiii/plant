import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import type { Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import Head from '@/components/site/Head';
import ListView from '@/components/shop/ListView';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'list', 'list', false);
}

export default async function List({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  return (
    <section className="list-page">
      <Head lang={lang} title={d.list.title} />
      <div className="wrap">
        <ListView lang={lang} d={{ list: d.list, ui: d.ui, cat: d.cat, form: d.form, selector: d.selector, nav: d.nav }} />
      </div>
    </section>
  );
}
