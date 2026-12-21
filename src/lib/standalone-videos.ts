import 'server-only';

import { cache } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { qaGateEnabled } from '@/lib/qa-gate';
import { standaloneVideoSlug, videoPayload, type QaVideoPayload } from '@/lib/qa-resource-contract';
import { readQaResources } from '@/lib/qa-resources';

export type QaStandaloneVideo = QaVideoPayload & { slug: string; updatedAt: string };

export const getQaStandaloneVideos = cache(async (): Promise<QaStandaloneVideo[]> => {
  if (!qaGateEnabled()) return [];
  const changes = await readQaResources('videos').catch(error => {
    unstable_rethrow(error);
    return [];
  });
  return changes.flatMap(change => {
    if (!standaloneVideoSlug.safeParse(change.slug).success) return [];
    const { data } = videoPayload.safeParse(change.payload);
    if (!data?.standalonePage) return [];
    return [{ ...data, slug: change.slug, updatedAt: change.updated_at }];
  });
});
