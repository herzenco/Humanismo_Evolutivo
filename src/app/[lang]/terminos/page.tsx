import { notFound } from 'next/navigation';
import PageWrapper from '@/components/layout/PageWrapper';
import View from './View';
import { pageMetadata } from '@/lib/seo';
import { isLanguage } from '@/lib/site';
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return pageMetadata({ title: 'Términos y condiciones de uso', description: 'Términos y condiciones de uso del sitio de Fundación Humanismo Evolutivo.', path: '/terminos', language: lang, index: true });
}
export default function Page() { return <PageWrapper><View /></PageWrapper>; }
