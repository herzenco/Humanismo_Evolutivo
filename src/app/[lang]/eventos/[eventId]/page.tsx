import { notFound } from 'next/navigation';
import View from './View';
import { getEvents } from '@/lib/events';
import { pageMetadata } from '@/lib/seo';
import { isLanguage } from '@/lib/site';
import { contentDictionary } from '@/lib/content';
import { getPublicSiteData } from '@/lib/public-content';
type Params = { lang: string; eventId: string };

async function findEvent({ lang, eventId }: Params) {
  if (!isLanguage(lang)) notFound();
  const events = await getEvents(lang);
  const event = events.find(item => item.id === eventId);
  if (!event) notFound();
  return { lang, event, events };
}

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { lang, event } = await findEvent(await params);
  const dictionary = event.managed ? {} : contentDictionary(lang, (await getPublicSiteData()).content);
  return pageMetadata({
    title: dictionary[event.titleKey] ?? event.titleKey,
    description: (dictionary[event.descriptionKey] ?? event.descriptionKey).slice(0, 160),
    image: event.imageUrl,
    path: `/eventos/${event.id}`,
    language: lang,
  });
}
export default async function Page({ params }: { params: Promise<Params> }) {
  const { event, events } = await findEvent(await params);
  return <View event={event} relatedEvents={events.filter(item => item.id !== event.id).slice(0, 2)} />;
}
