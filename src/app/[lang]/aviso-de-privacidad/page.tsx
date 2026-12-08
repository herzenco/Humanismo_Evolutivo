import { notFound } from 'next/navigation';
import PageWrapper from '@/components/layout/PageWrapper';
import { LegalArticle } from '@/components/legal/LegalArticle';
import { PRIVACY_PATH } from '@/config/legal';
import { integralNotice } from '@/lib/legal/notices';
import { pageMetadata } from '@/lib/seo';
import { isLanguage } from '@/lib/site';

const title = 'Política de privacidad';
const description = 'Aviso de privacidad integral de Fundación Humanismo Evolutivo sobre el tratamiento de datos personales.';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return pageMetadata({ title, description, path: PRIVACY_PATH, language: lang, index: true });
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return <PageWrapper><LegalArticle document={integralNotice()} /></PageWrapper>;
}
