import { videos } from '@/data/media';
import { notFound } from 'next/navigation';
import View from './View';
import StandaloneVideo from './StandaloneVideo';
import { isLanguage, localizedPath, QA_MARKETING_ORIGIN } from '@/lib/site';
import { pageMetadata } from '@/lib/seo';
import { contentDictionary } from '@/lib/content';
import { getPublicSiteData } from '@/lib/public-content';
import { qaVideoCopy } from '@/lib/qa-video-placement';
import { getQaStandaloneVideos } from '@/lib/standalone-videos';
type Params = { lang: string; videoId: string };
export function generateStaticParams() { return ['es', 'en'].flatMap(lang => videos.map(video => ({ lang, videoId: String(video.id) }))); }
export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { lang, videoId } = await params;
  if (!isLanguage(lang)) notFound();
  const video = videos.find(video => String(video.id) === videoId);
  if (!video) {
    const standalone = (await getQaStandaloneVideos()).find(entry => entry.slug === videoId);
    if (!standalone) notFound();
    const { title, description } = qaVideoCopy(standalone, lang);
    const path = `/video/${standalone.slug}`;
    const canonical = new URL(localizedPath(path, lang), QA_MARKETING_ORIGIN).href;
    const metadata = pageMetadata({
      title: (lang === 'es' && standalone.seoTitle) || title,
      description: ((lang === 'es' && standalone.seoDescription) || description).slice(0, 160),
      path,
      language: lang,
      image: new URL(standalone.poster, QA_MARKETING_ORIGIN).href,
      index: false,
    });
    return {
      ...metadata,
      alternates: { canonical },
      openGraph: { ...metadata.openGraph, url: canonical },
    };
  }
  const dictionary = contentDictionary(lang, (await getPublicSiteData()).content);
  const title = videoId === '1'
    ? lang === 'es' ? 'Video: ingreso de Marcos Constandse a la SMGE' : 'Video: Marcos Constandse joins the SMGE'
    : dictionary[video.titleKey];
  const description = videoId === '1'
    ? lang === 'es'
      ? 'Mira la grabación de la ceremonia de ingreso de Marcos Constandse Madrazo a la Sociedad Mexicana de Geografía y Estadística.'
      : 'Watch the recording of Marcos Constandse Madrazo’s induction into the Mexican Society of Geography and Statistics.'
    : dictionary[video.descriptionKey].slice(0, 160);
  return pageMetadata({ title, description, path: `/video/${videoId}`, language: lang, image: video.imageUrl });
}
export default async function Page({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  if (!isLanguage(resolved.lang)) notFound();
  if (videos.some(video => String(video.id) === resolved.videoId)) {
    return <View params={Promise.resolve(resolved)} />;
  }
  const video = (await getQaStandaloneVideos()).find(entry => entry.slug === resolved.videoId);
  if (!video) notFound();
  return <StandaloneVideo video={video} language={resolved.lang} />;
}
