'use client';

import ExternalPlayer from '@/components/design/ExternalPlayer';

import { youtubeEmbedUrl } from '@/config/home-videos';
import { useState, type ReactNode, type Ref } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { useTx } from '@/components/design/useTx';
import { useLanguage } from '@/contexts/LanguageContext';
import { PhilosopherDisclaimer } from '@/components/design/PhilosopherDisclaimer';

type Props = { title: string; className?: string; children: ReactNode; triggerRef?: Ref<HTMLButtonElement>; disclaimer?: boolean; 'aria-label'?: string } & ({ videoId: string; videoSrc?: never; poster?: never } | { videoSrc: string; poster?: string; videoId?: never });
export default function VideoDialog({ videoId, videoSrc, poster, title, className, children, triggerRef, disclaimer = false, ...props }: Props) {
  const tx = useTx();
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><button type="button" ref={triggerRef} className={className} {...props}>{children}</button></DialogTrigger>
    <DialogContent className="site-video-dialog w-[calc(100%-2rem)] max-w-4xl border-gold/40 bg-[#173F2C] p-6 text-white">
      <DialogTitle className="pr-8 font-heading text-3xl">{title}</DialogTitle>
      <DialogDescription className="sr-only">{tx("Video de presentación de Humanismo Evolutivo.")}</DialogDescription>
      {open && videoSrc ? <video className="aspect-video max-h-[calc(100dvh-8rem)] w-full rounded-xl object-contain" src={videoSrc} poster={poster} controls playsInline preload="metadata" aria-label={title} /> : open && videoId ? <ExternalPlayer src={youtubeEmbedUrl(videoId)} title={title} provider="YouTube" /> : null}
      {disclaimer ? <PhilosopherDisclaimer language={language} tone="onDark" /> : null}
    </DialogContent>
  </Dialog>;
}
