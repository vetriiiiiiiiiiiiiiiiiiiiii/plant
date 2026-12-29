import type { Metadata } from 'next';
import type { Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import ProductPage from '@/components/shop/ProductPage';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'c08', 'c08');
}
export default async function Page({ params }: P) {
  return <ProductPage lang={(await params).lang} model="c08" />;
}
