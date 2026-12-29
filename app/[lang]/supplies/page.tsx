import type { Metadata } from 'next';
import type { Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import SuppliesPage from '@/components/shop/SuppliesPage';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'supplies', 'supplies');
}
export default async function Supplies({ params }: P) {
  return <SuppliesPage lang={(await params).lang} />;
}
