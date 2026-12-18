import { WebPageJsonLd } from '@/components/seo/JsonLd';
import { notFound } from 'next/navigation';
import { getBooks } from '@/lib/qa-resources';
import View from './View';
import { pageMetadata } from '@/lib/seo';
import { isLanguage, type Language } from '@/lib/site';
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return pageMetadata(pageDetails(lang));
}

function pageDetails(lang: Language) {
  return { title: lang === 'es' ? 'Libros de Marcos Constandse Madrazo' : 'Books by Marcos Constandse Madrazo', description: lang === 'es' ? 'Descubre y descarga libros de filosofía, espiritualidad y ecología de Marcos Constandse Madrazo, incluido Yo soy nosotros.' : 'Discover and download books on philosophy, spirituality and ecology by Marcos Constandse Madrazo, including I Am Us.', path: '/libros', language: lang };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return <>
    <WebPageJsonLd {...pageDetails(lang)} />
    <View books={await getBooks()} />
  </>;
}
