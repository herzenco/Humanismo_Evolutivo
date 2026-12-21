import 'server-only';

import { cache } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { qaGateEnabled } from '@/lib/qa-gate';
import { editorialPagePayload, type EditorialPagePayload } from '@/lib/qa-resource-contract';
import { readQaResources } from '@/lib/qa-resources';

export const QA_MARKETING_ORIGIN = 'https://qa.humanismoevolutivo.com';

type PublishedPage = EditorialPagePayload & { slug: string; updatedAt: string };

export const getQaEditorialPages = cache(async (): Promise<PublishedPage[]> => {
  if (!qaGateEnabled()) return [];
  const changes = await readQaResources('paginas').catch(error => {
    unstable_rethrow(error);
    return [];
  });
  return changes.flatMap(change => {
    const parsed = editorialPagePayload.safeParse(change.payload);
    if (!parsed.success) return [];
    return [{ ...parsed.data, slug: change.slug, updatedAt: change.updated_at }];
  });
});
