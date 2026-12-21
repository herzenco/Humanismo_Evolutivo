import 'server-only';

import { cache } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { events, type Event } from '@/data/events';
import { eventPayload } from '@/lib/event-payload';
import { qaGateEnabled } from '@/lib/qa-gate';
import { readQaResources } from '@/lib/qa-resources';
import type { Language } from '@/lib/site';

export const getEvents = cache(async (language: Language): Promise<Event[]> => {
  if (!qaGateEnabled()) return events;
  const changes = await readQaResources('eventos').catch(error => {
    unstable_rethrow(error);
    // Existing event links stay available if the QA editorial reader is unavailable.
    return [];
  });
  const entries = new Map(events.map(event => [event.id, event]));
  for (const change of changes) {
    if (entries.has(change.slug)) continue;
    const { data } = eventPayload.safeParse(change.payload);
    if (!data) continue;
    entries.set(change.slug, {
      id: change.slug,
      managed: true,
      titleKey: (language === 'en' && data.titleEn) || data.title,
      descriptionKey: (language === 'en' && data.descriptionEn) || data.description,
      categoryKey: data.category,
      date: data.date,
      endDate: data.endDate,
      location: data.location,
      imageUrl: data.imageUrl,
      imageAlt: data.imageAlt,
      registrationUrl: data.registrationUrl,
    });
  }
  return [...entries.values()].sort((left, right) => right.date.localeCompare(left.date));
});
