'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { PlayCircle } from 'lucide-react';
import ExternalPlayer from '@/components/design/ExternalPlayer';
import { PhilosopherDisclaimer } from '@/components/design/PhilosopherDisclaimer';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { homeVideos, youtubeEmbedUrl } from '@/config/home-videos';

const video = homeVideos.philosophers;
const storageKey = `welcomeVideoSeen:${video.id}`;
let seenInMemory = false;

function alreadySeen() {
  try {
    return seenInMemory || localStorage.getItem(storageKey) === 'true';
  } catch {
    return seenInMemory;
  }
}

export default function WelcomeVideoOverlay({ replay = false }: { replay?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const previousFocus = useRef<HTMLElement | null>(null);

  function show() {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
    seenInMemory = true;
    try { localStorage.setItem(storageKey, 'true'); } catch { /* Storage may be disabled. */ }
    window.dataLayer?.push({ event: 'welcome_video_open', video_id: video.id });
  }

  useEffect(() => {
    if (replay || alreadySeen() || /^\/(?:(?:en|es)\/)?(?:resources|buscar)(?:\/|$)/.test(pathname)) return;
    const timer = setTimeout(() => {
      if (!alreadySeen() && !document.querySelector('[role="dialog"][data-state="open"]')) show();
    }, 5000);
    return () => clearTimeout(timer);
  }, [replay, pathname]);

  return <>
    {replay && <button type="button" onClick={show} className="design-button design-button-gold">
      <PlayCircle size={20} aria-hidden="true" /> Volver a ver a los tres filósofos
    </button>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="site-video-dialog w-[calc(100%-2rem)] max-w-4xl border-gold/40 bg-[#173F2C] p-5 text-white"
        onCloseAutoFocus={event => {
          event.preventDefault();
          const previous = previousFocus.current;
          const target = previous?.isConnected && previous !== document.body
            ? previous : document.getElementById('contenido-principal');
          target?.focus({ preventScroll: true });
        }}>
        <DialogTitle className="pr-8 font-heading text-3xl">Conoce a los tres filósofos</DialogTitle>
        <DialogDescription className="sr-only">Sócrates, Platón y Aristóteles presentan el Humanismo Evolutivo Transpersonal.</DialogDescription>
        {open && (video.youtubeId
          ? <ExternalPlayer src={youtubeEmbedUrl(video.youtubeId)} title="Los tres filósofos" provider="YouTube" onEnded={() => setOpen(false)} />
          : <video className="aspect-video w-full rounded-xl" src={video.src} poster={video.poster}
              controls playsInline preload="metadata" aria-label="Los tres filósofos" onEnded={() => setOpen(false)} />)}
        <PhilosopherDisclaimer language="es" tone="onDark" />
      </DialogContent>
    </Dialog>
  </>;
}
