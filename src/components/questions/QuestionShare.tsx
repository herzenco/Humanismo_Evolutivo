'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const supportsNativeShare = () => typeof navigator.share === 'function';
const serverSupportsNativeShare = () => false;

export default function QuestionShare({ title, url }: { title: string; url: string }) {
  const canShare = useSyncExternalStore(subscribe, supportsNativeShare, serverSupportsNativeShare);
  const [feedback, setFeedback] = useState<{ kind: 'copied' | 'link' } | null>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const encodedUrl = encodeURIComponent(url);

  useEffect(() => {
    if (feedback?.kind === 'link') {
      linkInput.current?.focus();
      return;
    }
    if (feedback?.kind !== 'copied') return;
    const timeout = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  async function share() {
    try {
      await navigator.share({ title, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFeedback({ kind: 'link' });
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback({ kind: 'copied' });
    } catch {
      setFeedback({ kind: 'link' });
    }
  }

  return <div className="questions-share" role="group" aria-label="Compartir">
    <div className="questions-share-actions">
      {canShare ? <button type="button" className="design-button design-button-outline" onClick={share}>Compartir</button> : null}
      <button type="button" className="design-button design-button-outline" onClick={copyLink}>Copiar enlace</button>
      <a className="design-button design-button-outline" href={`https://wa.me/?text=${encodedUrl}`} target="_blank" rel="noreferrer" aria-label="Compartir en WhatsApp">WhatsApp</a>
      <a className="design-button design-button-outline" href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noreferrer" aria-label="Compartir en Facebook">Facebook</a>
    </div>
    <div role="status">
      {feedback?.kind === 'copied' ? '¡Enlace copiado!' : null}
      {feedback?.kind === 'link' ? 'Copia el enlace manualmente.' : null}
    </div>
    {feedback?.kind === 'link' ? <input ref={linkInput} aria-label="Enlace" readOnly value={url} onFocus={event => event.currentTarget.select()} /> : null}
  </div>;
}
