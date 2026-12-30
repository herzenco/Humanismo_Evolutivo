import { ArrowLeft } from 'lucide-react';
import Link from '@/components/LocalizedLink';
import ExternalPlayer from '@/components/design/ExternalPlayer';
import { PhilosopherDisclaimer } from '@/components/design/PhilosopherDisclaimer';
import PageWrapper from '@/components/layout/PageWrapper';
import { youtubeEmbedUrl } from '@/config/home-videos';
import { qaVideoCopy, qaVideoSource } from '@/lib/qa-video-placement';
import type { Language } from '@/lib/site';
import type { QaStandaloneVideo } from '@/lib/standalone-videos';

const labels = {
  es: { introductions: 'Introducciones', documentaries: 'Documentales', events: 'Conferencias y eventos' },
  en: { introductions: 'Introductions', documentaries: 'Documentaries', events: 'Talks and events' },
};

export default function StandaloneVideo({ video, language }: { video: QaStandaloneVideo; language: Language }) {
  const { title, description } = qaVideoCopy(video, language);
  const playback = qaVideoSource(video.source, video.slug);
  return (
    <PageWrapper>
      <article>
        <header className="relative overflow-hidden bg-gradient-to-br from-navy-dark via-navy to-navy-light py-20 text-white md:py-28">
          <img src={video.poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-10" />
          <div className="container relative mx-auto px-6">
            <div className="mx-auto max-w-4xl">
              <Link href="/videos" className="mb-8 inline-flex items-center gap-2 text-white underline">
                <ArrowLeft size={20} aria-hidden="true" />{language === 'es' ? 'Ver todos los videos' : 'View all videos'}
              </Link>
              <p className="text-sm font-medium uppercase tracking-widest text-gold">{labels[language][video.category]}</p>
              <h1 className="mt-5 text-balance font-heading text-5xl font-light leading-tight md:text-7xl">{title}</h1>
              {video.duration && <p className="mt-5 text-white/80">{video.duration}</p>}
            </div>
          </div>
        </header>
        <div className="bg-white py-16 md:py-24">
          <div className="container mx-auto px-6">
            <div className="mx-auto max-w-4xl">
              {playback.youtubeId
                ? <ExternalPlayer src={youtubeEmbedUrl(playback.youtubeId)} title={title} provider="YouTube" />
                : <video className="aspect-video w-full rounded-xl bg-navy-dark" src={playback.src}
                    poster={video.poster} controls playsInline preload="metadata" aria-label={title} />}
              {video.slug === 'philosophers' && <PhilosopherDisclaimer language={language} />}
              <div className="resource-prose mt-10 whitespace-pre-line"><p>{description}</p></div>
            </div>
          </div>
        </div>
      </article>
    </PageWrapper>
  );
}
