import { homeVideos } from '../config/home-videos';
import { videos } from './media';
import { events } from './events';

type Category = 'introductions' | 'documentaries' | 'events' | 'questions';
export type LibraryVideo = {
  id: string; title: string; description: string; category: Category;
  poster: string; duration?: string; detailPath?: string;
  animatedPhilosophers?: boolean;
} & ({ src: string; youtubeId?: never } | { youtubeId: string; src?: never });
export function youtubeId(url: string) {
  const parsed = new URL(url);
  return parsed.hostname === 'youtu.be' ? parsed.pathname.slice(1) : parsed.searchParams.get('v') || parsed.pathname.split('/').pop()!;
}
export function videoDuration(seconds: number) {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
export function videoLibrary(t: (key: string) => string, language: 'es' | 'en'): LibraryVideo[] {
  const es = language === 'es';
  const entries: LibraryVideo[] = [
    { id:'introduction', title:es ? 'Introducción a Parque Cancún' : 'Introduction to Parque Cancún', description:es ? 'La bienvenida a Parque Cancún y al Humanismo Evolutivo.' : 'A welcome to Parque Cancún and Evolutionary Humanism.', category:'introductions', ...(homeVideos.introduction.youtubeId ? { youtubeId:homeVideos.introduction.youtubeId } : { src:homeVideos.introduction.src }), poster:homeVideos.documentary.poster, duration:videoDuration(homeVideos.introduction.durationSeconds) },
    { id:'philosophers', title:es ? 'Introducción al Humanismo Evolutivo Transpersonal' : 'Introduction to Transpersonal Evolutionary Humanism', description:es ? 'Sócrates, Platón y Aristóteles acompañan esta introducción a la filosofía.' : 'Socrates, Plato and Aristotle guide this introduction to the philosophy.', category:'introductions', animatedPhilosophers:true, ...(homeVideos.philosophers.youtubeId ? { youtubeId:homeVideos.philosophers.youtubeId } : { src:homeVideos.philosophers.src }), poster:'/design/e9d8b6dd9b5bae33ad53213e7108d372.jpg', duration:videoDuration(homeVideos.philosophers.durationSeconds) },
    { id:'documentary', title:es ? 'Documental completo · Parque Cancún' : 'Full documentary · Parque Cancún', description:es ? 'Recorre Parque Cancún y sus jardines de evolución, meditación y filosofía.' : 'Explore Parque Cancún and its gardens of evolution, meditation and philosophy.', category:'documentaries', youtubeId:homeVideos.documentary.youtubeId, poster:homeVideos.documentary.poster },
    {
      id: 'informativo-en-punto-humanismo-evolutivo',
      title: es
        ? 'Filosofía del Humanismo Evolutivo Transpersonal · Informativo En Punto'
        : 'Philosophy of Transpersonal Evolutionary Humanism · Informativo En Punto',
      description: es
        ? 'En Informativo En Punto, Marcos Constandse Madrazo cuenta cómo su búsqueda personal dio origen al Humanismo Evolutivo Transpersonal. Habla del desarrollo de la conciencia y presenta los jardines de evolución, meditación y filosofía de Parque Cancún, donde se ofrecen clases gratuitas.'
        : 'On Informativo En Punto, Marcos Constandse Madrazo shares how his personal search led to Transpersonal Evolutionary Humanism. He discusses the development of consciousness and introduces Parque Cancún’s gardens of evolution, meditation, and philosophy, where free classes are offered.',
      category: 'events',
      youtubeId: '5fSIWDtI1H0',
      poster: 'https://i.ytimg.com/vi/5fSIWDtI1H0/mqdefault.jpg',
      duration: videoDuration(24 * 60 + 57),
    },
    ...videos.map(video => ({ id:`video-${video.id}`,title:t(video.titleKey),description:t(video.descriptionKey),category:'events' as const,youtubeId:youtubeId(video.videoUrl),poster:video.imageUrl,duration:video.duration })),
    ...events.filter(event => event.videoUrl).map(event => ({ id:`event-${event.id}`,title:t(event.titleKey),description:t(event.descriptionKey),category:'events' as const,youtubeId:youtubeId(event.videoUrl!),poster:event.imageUrl })),
  ];
  if (homeVideos.tutorial.youtubeId) {
    entries.splice(2, 0, {
      id: 'tutorial',
      title: es ? 'Descubre todo su contenido' : 'Explore the website',
      description: es ? 'Un recorrido por el sitio de Humanismo Evolutivo.' : 'A tour of the Evolutionary Humanism website.',
      category: 'introductions',
      youtubeId: homeVideos.tutorial.youtubeId,
      poster: '/design/d9ef2c3feb3964e9f2f4951421e08277.webp',
    });
  }
  const seen = new Set<string>();
  return entries.filter(video => {
    const source = video.src || `youtube:${video.youtubeId}`;
    if (seen.has(source)) return false;
    seen.add(source); return true;
  });
}
