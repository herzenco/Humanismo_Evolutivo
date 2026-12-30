import type { MetadataRoute } from 'next';
import { getMagazineArticles, getQuestions } from '@/lib/qa-resources';
import { publishedQuestions, questionPath } from '@/data/questions';
import { indexablePaths } from '@/lib/indexable-paths';
import { hreflangLanguages } from '@/lib/release-flags';
import { absoluteUrl, siteOrigin } from '@/lib/site';
import { getEvents } from '@/lib/events';
import { getQaEditorialPages } from '@/lib/editorial-pages';
import { getQaStandaloneVideos } from '@/lib/standalone-videos';

function localized(path: string, lastModified?: string): MetadataRoute.Sitemap[number] {
  return {
    url: absoluteUrl(path),
    alternates: { languages: hreflangLanguages(absoluteUrl(path), absoluteUrl(path, 'en')) },
    ...(lastModified ? { lastModified } : {}),
  };
}

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [resourceArticles, questionRecords, events, pages, videos] = await Promise.all([
    getMagazineArticles(), getQuestions(), getEvents('es'), getQaEditorialPages(), getQaStandaloneVideos(),
  ]);
  const questions = publishedQuestions(questionRecords);
  return [
    ...indexablePaths().map(path => localized(path)),
    ...events.filter(event => event.managed).map(event => localized(`/eventos/${event.id}`)),
    ...pages.map(page => ({
      url: new URL(`/paginas/${page.slug}`, siteOrigin()).href,
      lastModified: page.updatedAt,
    })),
    ...videos.map(video => ({
      url: new URL(`/video/${video.slug}`, siteOrigin()).href,
      lastModified: video.updatedAt,
    })),
    { url: absoluteUrl('/resources') },
    ...resourceArticles.map(article => ({
      url: absoluteUrl(`/resources/${article.slug}`),
      lastModified: article.updatedAt,
    })),
    ...(questions.length ? [localized('/51preguntas')] : []),
    ...questions.map(question => localized(questionPath(question), question.updatedAt || question.publishedAt)),
  ];
}
