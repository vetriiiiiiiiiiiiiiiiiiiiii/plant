import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CATEGORIES, type Category } from '@/lib/catalogue';
import type { Locale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import SuppliesPage from '@/components/shop/SuppliesPage';

type P = { params: Promise<{ lang: Locale; category: Category }> };
export const generateStaticParams = () => CATEGORIES.map((category) => ({ category }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, category } = await params;
  if (!CATEGORIES.includes(category)) notFound();
  return pageMetadata(lang, category, `supplies/${category}`);
}
export default async function SuppliesCategory({ params }: P) {
  const { lang, category } = await params;
  if (!CATEGORIES.includes(category)) notFound();
  return <SuppliesPage lang={lang} category={category} />;
}
