'use client';

import type { Ref } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTx } from '@/components/design/useTx';
import { homeVideoPlayback, homeVideos } from '@/config/home-videos';
import { PlayCircle } from 'lucide-react';
import VideoDialog from './VideoDialog';

export function TutorialVideoButton() {
  const tx = useTx();
  if (homeVideos.tutorial.youtubeId) {
    return <VideoDialog videoId={homeVideos.tutorial.youtubeId} title={tx("Descubre todo su contenido")} className="home-tutorial-button"><PlayCircle size={20} aria-hidden="true" />{tx("Descubre todo su contenido")}</VideoDialog>;
  }

  return <a href="#contenidos" className="home-tutorial-button">{tx("Descubre todo su contenido")}</a>;
}

export function PhilosophersVideo({ triggerRef }: { triggerRef?: Ref<HTMLButtonElement> }) {
  const tx = useTx();
  const { language } = useLanguage();
  return <VideoDialog triggerRef={triggerRef} {...homeVideoPlayback(homeVideos.philosophers)} title={tx("Introducción al Humanismo Evolutivo")} disclaimer className="design-button home-philosophers-action">
    <PlayCircle size={20} aria-hidden="true" /><span>{language === 'es' ? 'Ver el video de los tres filósofos' : 'Watch the three philosophers video'}</span>
  </VideoDialog>;
}
