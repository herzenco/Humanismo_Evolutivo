'use client';
import { useMemo, useState } from 'react';
import { ArrowUpRight, Play, Search } from 'lucide-react';
import Link from '@/components/LocalizedLink';
import { useLanguage } from '@/contexts/LanguageContext';
import { videoLibrary, type LibraryVideo } from '@/data/video-library';
import type { resourceRow } from '@/lib/qa-resource-contract';
import { applyQaVideoChanges } from '@/lib/qa-video-placement';
import type { z } from 'zod';
import VideoDialog from './VideoDialog';
import { PhilosopherDisclaimer } from '@/components/design/PhilosopherDisclaimer';

export default function VideoLibrary({ changes, questionVideos, qaPlacementsEnabled }: {
  changes: z.infer<typeof resourceRow>[];
  questionVideos: LibraryVideo[];
  qaPlacementsEnabled: boolean;
}) {
  const { t, language } = useLanguage();
  const es = language === 'es';
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('all');
  const all = useMemo(() => applyQaVideoChanges(
    [...videoLibrary(t, language), ...questionVideos], changes, language, qaPlacementsEnabled,
  ), [t, language, changes, questionVideos, qaPlacementsEnabled]);
  const categories = {
    all: es ? 'Todos los videos' : 'All videos',
    introductions: es ? 'Introducciones' : 'Introductions',
    documentaries: es ? 'Documentales' : 'Documentaries',
    events: es ? 'Conferencias y eventos' : 'Talks and events',
    questions: es ? 'Las 51 preguntas' : 'The 51 questions',
  };
  const normalize = (value:string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const searchTerm = normalize(query.trim());
  const filtered = all.filter(video => (category === 'all' || video.category === category) && normalize(`${video.title} ${video.description}`).includes(searchTerm));
  return <div className="video-library">
    <div className="video-library-tools">
      <label><Search size={18} aria-hidden="true"/><span className="sr-only">{es ? 'Buscar videos' : 'Search videos'}</span><input type="search" value={query} placeholder={es ? 'Buscar por título o tema…' : 'Search by title or topic…'} onChange={event => setQuery(event.target.value)}/></label>
      <label><span className="sr-only">{es ? 'Categoría de videos' : 'Video category'}</span><select value={category} onChange={event => setCategory(event.target.value)}>{Object.entries(categories).map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select></label>
    </div>
    <p className="video-library-count" role="status">{filtered.length} {filtered.length === 1 ? 'video' : 'videos'} · {es ? 'Biblioteca de videos del sitio' : 'Website video library'}</p>
    {filtered.some(video => video.animatedPhilosophers) ? <PhilosopherDisclaimer language={language} /> : null}
    <div className="video-gallery">{filtered.map(video => <article className="video-gallery-card" key={video.id}>
      <div className="video-gallery-thumbnail"><img width="640" height="360" src={video.poster} alt="" loading="lazy"/><span><Play size={16} aria-hidden="true"/>{video.duration || (es ? 'Video completo' : 'Full video')}</span></div>
      <div className="video-gallery-copy"><span className="design-eyebrow">{categories[video.category]}</span><h3>{video.title}</h3><p>{video.description}</p>
        <VideoDialog {...(video.src ? {videoSrc:video.src,poster:video.poster} : {videoId:video.youtubeId!})} title={video.title} disclaimer={Boolean(video.animatedPhilosophers)} aria-label={`${es ? 'Ver video' : 'Watch video'}: ${video.title}`} className="design-button video-library-play"><Play size={18} aria-hidden="true"/>{es ? 'Ver video' : 'Watch video'}</VideoDialog>
        {video.detailPath && <Link href={video.detailPath} className="design-text-link" aria-label={`${es ? 'Página del video' : 'Video page'}: ${video.title}`}>
          {es ? 'Página del video' : 'Video page'}<ArrowUpRight size={17} aria-hidden="true" />
        </Link>}
      </div>
    </article>)}</div>
    {!filtered.length ? <p>{es ? 'No se encontraron videos. Prueba con otra búsqueda.' : 'No videos found. Try another search.'}</p> : null}
  </div>;
}
