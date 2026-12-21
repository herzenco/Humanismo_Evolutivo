'use client';

import Link from '@/components/LocalizedLink';
import { ArrowRight, CalendarDays, MapPin, Video } from 'lucide-react';
import PageWrapper from '@/components/layout/PageWrapper';
import EventsIntro from '@/components/design/EventsIntro';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatEventDates, type Event } from '@/data/events';

export default function EventsPage({ events }: { events: Event[] }) {
  const { t, language } = useLanguage();
  const es = language === 'es';
  return (
    <PageWrapper>
      <EventsIntro eventCount={events.length} managed={events.some(event => event.managed)} />
      <section id="lista-eventos" className="design-event-list">
        <div className="design-content-width">
          <div className="design-section-heading">
            <span className="design-eyebrow">{es ? 'ENCUENTROS Y CONVERSACIONES' : 'MEETINGS AND CONVERSATIONS'}</span>
            <h2>{es ? 'Presentaciones y conferencias' : 'Presentations and conferences'}</h2>
          </div>
          {events.map((event, index) => {
            const text = event.managed ? (value: string) => value : t;
            const title = text(event.titleKey);
            const href = `/eventos/${event.id}`;
            return (
              <article className="design-event-card" key={event.id}>
                <Link href={href} className="design-event-image" aria-label={title}>
                  <img src={event.imageUrl} alt={event.imageAlt || title} loading="lazy" />
                </Link>
                <div>
                  <div className="design-tags">
                    {index === 0 && <span>{es ? 'MÁS RECIENTE' : 'MOST RECENT'}</span>}
                    <span>{text(event.categoryKey)}</span>
                    {event.videoUrl && <span><Video size={15} />{es ? 'Con video' : 'Video available'}</span>}
                  </div>
                  <h2><Link href={href}>{title}</Link></h2>
                  <p>{text(event.descriptionKey)}</p>
                  <div className="design-event-meta">
                    <span><CalendarDays size={18} />{formatEventDates(event, language)}</span>
                    <span><MapPin size={18} />{event.location}</span>
                  </div>
                  <Link href={href} className="design-button">
                    {es ? 'Explorar evento' : 'Explore event'}<ArrowRight size={18} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </PageWrapper>
  );
}
