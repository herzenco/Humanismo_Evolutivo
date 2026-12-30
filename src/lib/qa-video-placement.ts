import { youtubeIdFor } from '../config/youtube.ts';
import type { z } from 'zod';
import type { LibraryVideo } from '@/data/video-library';
import { standaloneVideoSlug, videoPayload, type QaVideoPayload, type resourceRow } from '@/lib/qa-resource-contract';
import type { Language } from '@/lib/site';

export function qaVideoCopy(video: QaVideoPayload, language: Language) {
  return {
    title: language === 'en' ? video.titleEn || video.title : video.title,
    description: language === 'en' ? video.descriptionEn || video.description : video.description,
  };
}

export function qaVideoSource(source: string, slug: string) {
  const youtubeId = youtubeIdFor(slug);
  if (youtubeId) return { youtubeId };
  return source.startsWith('youtube:') ? { youtubeId: source.slice(8) } : { src: source };
}

export function applyQaVideoChanges(
  baseline: LibraryVideo[],
  changes: z.infer<typeof resourceRow>[],
  language: Language,
  qaPlacementsEnabled: boolean,
): LibraryVideo[] {
  const entries = new Map(baseline.map(video => [video.id, video]));
  for (const change of changes) {
    if (change.payload === null) {
      entries.delete(change.slug);
      continue;
    }
    const { data } = videoPayload.safeParse(change.payload);
    if (!data) continue;
    if (!qaPlacementsEnabled && (data.showInLibrary !== undefined || data.standalonePage !== undefined)) continue;
    if (data.showInLibrary === false) {
      entries.delete(change.slug);
      continue;
    }
    entries.set(change.slug, {
      id: change.slug,
      ...qaVideoCopy(data, language),
      category: data.category,
      poster: data.poster,
      duration: data.duration,
      ...qaVideoSource(data.source, change.slug),
      ...(change.slug === 'philosophers' ? { animatedPhilosophers: true } : {}),
      ...(qaPlacementsEnabled && data.standalonePage && standaloneVideoSlug.safeParse(change.slug).success
        ? { detailPath: `/video/${change.slug}` } : {}),
    });
  }
  return [...entries.values()];
}
