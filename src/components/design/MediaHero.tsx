import { Headphones } from 'lucide-react';
import Image from 'next/image';
import type { Language } from '@/lib/site';

const descriptions = {
  videos: {
    es: 'Explora introducciones, documentales y conferencias sobre el Humanismo Evolutivo.',
    en: 'Explore introductions, documentaries and talks on Evolutionary Humanism.',
  },
  podcasts: {
    es: 'Escucha conversaciones y reflexiones sobre conciencia, filosofía, ecología y espíritu.',
    en: 'Listen to conversations and reflections on consciousness, philosophy, ecology and spirituality.',
  },
};

export function mediaDescription(kind: keyof typeof descriptions, language: Language) {
  return descriptions[kind][language];
}

export default function MediaHero({ kind, language }: { kind: keyof typeof descriptions; language: Language }) {
  const podcasts = kind === 'podcasts';
  return <section className="design-media-hero">
    <div className="design-content-width design-split">
      <div>
        <h1>{podcasts ? 'Podcasts' : 'Videos'}</h1>
        <p>{mediaDescription(kind, language)}</p>
      </div>
      <div className="design-media-art" aria-hidden="true">
        {podcasts ? <div><Headphones strokeWidth={1} /><span className="design-wave">▂ ▄ ▆ █ ▆ ▄ ▂</span></div> :
          <div className="design-video-hero-photo">
            <Image src="/design/d9ef2c3feb3964e9f2f4951421e08277.webp" alt="" fill sizes="(max-width: 1023px) 250px, 320px" />
          </div>}
        <span>HUMANISMO EVOLUTIVO</span>
      </div>
    </div>
  </section>;
}
