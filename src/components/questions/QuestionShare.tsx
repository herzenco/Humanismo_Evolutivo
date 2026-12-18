'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const supportsNativeShare = () => typeof navigator.share === 'function';
const serverSupportsNativeShare = () => false;

export default function QuestionShare({ title, url }: { title: string; url: string }) {
  const canShare = useSyncExternalStore(subscribe, supportsNativeShare, serverSupportsNativeShare);
  const [feedback, setFeedback] = useState<'copied' | 'link' | null>(null);
  const encodedUrl = encodeURIComponent(url);

  useEffect(() => {
    if (feedback !== 'copied') return;
    const timeout = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  async function share() {
    try {
      await navigator.share({ title, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFeedback('link');
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback('copied');
    } catch {
      setFeedback('link');
    }
  }

  return <div className="questions-share" role="group" aria-label="Compartir">
    <div className="questions-share-actions">
      {canShare ? <button type="button" className="design-button design-button-outline" onClick={share}>Compartir</button> : null}
      <button type="button" className="design-button design-button-outline" onClick={copyLink}>Copiar enlace</button>
      <a className="design-button design-button-outline" href={`https://wa.me/?text=${encodedUrl}`} target="_blank" rel="noreferrer" aria-label="Compartir en WhatsApp">WhatsApp</a>
      <a className="design-button design-button-outline" href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noreferrer" aria-label="Compartir en Facebook">Facebook</a>
    </div>
    <div role="status">{feedback === 'copied' ? '¡Enlace copiado!' : null}</div>
    {feedback === 'link' ? <input aria-label="Enlace" readOnly value={url} onFocus={event => event.currentTarget.select()} /> : null}
  </div>;
}
