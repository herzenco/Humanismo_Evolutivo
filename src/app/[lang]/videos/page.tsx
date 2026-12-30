import { WebPageJsonLd } from '@/components/seo/JsonLd';
import { getQuestions, readQaResources } from '@/lib/qa-resources';
import { notFound } from 'next/navigation';
import MediaHero, { mediaDescription } from '@/components/design/MediaHero';
import VideoLibrary from '@/components/design/VideoLibrary';
import PageWrapper from '@/components/layout/PageWrapper';
import { questionPlayback } from '@/config/youtube';
import { publishedQuestions } from '@/data/questions';
import { videoDuration, type LibraryVideo } from '@/data/video-library';
import { pageMetadata } from '@/lib/seo';
import { qaGateEnabled } from '@/lib/qa-gate';
import { isLanguage } from '@/lib/site';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return pageMetadata({ title: 'Videos', description: mediaDescription('videos', lang), path: '/videos', language: lang, index: true });
}

export default async function VideosPage({ params }: Props) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  const [changes, questions] = await Promise.all([readQaResources('videos'), getQuestions()]);
  const englishTitles = new Map(questions.map(question => [question.number, question.titleEn]));
  const questionVideos = publishedQuestions(questions).flatMap((question): LibraryVideo[] => {
    const videos = question.videos ?? [];
    const title = lang === 'en' ? englishTitles.get(question.number) ?? question.title : question.title;
    const mapped = questionPlayback(question.number);
    if (mapped) return [{
      id: `pregunta_${question.number}`, title, description: question.description,
      category: 'questions', animatedPhilosophers: true, ...mapped,
      duration: videos[0] && videoDuration(videos[0].durationSeconds),
    }];
    return videos.map(video => ({
      id: `question-${question.number}-${video.src}`,
      title: videos.length > 1 ? `${title} · ${video.label}` : title,
      description: question.description,
      category: 'questions' as const,
      animatedPhilosophers: video.kind === 'dialogue',
      src: video.src,
      poster: video.poster,
      duration: videoDuration(video.durationSeconds),
    }));
  });
  return <PageWrapper>
    <WebPageJsonLd title="Videos" description={mediaDescription('videos', lang)} path="/videos" language={lang} />
    <MediaHero kind="videos" language={lang} />
    <section className="design-media-list">
      <div className="design-content-width">
        <div className="design-section-heading"><h2>{lang === 'es' ? 'Ideas que nos conectan' : 'Ideas that connect us'}</h2></div>
        <VideoLibrary changes={changes} questionVideos={questionVideos} qaPlacementsEnabled={qaGateEnabled()} />
      </div>
    </section>
  </PageWrapper>;
}
