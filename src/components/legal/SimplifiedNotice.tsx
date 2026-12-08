import Link from '@/components/LocalizedLink';
import { simplifiedNotice, secondaryPurposeConsentWording, type Block, type Inline } from '@/lib/legal/notices';

function Inlines({ parts }: { parts: Inline[] }) {
  return parts.map((part, index) => {
    if (typeof part === 'string') return part;
    if ('strong' in part) return <strong key={index}>{part.strong}</strong>;
    if ('em' in part) return <em key={index}>{part.em}</em>;
    if ('marker' in part) return <strong key={index} className="legal-marker">{part.marker}</strong>;
    return <Link key={index} className="underline" href={part.href}>{part.link}</Link>;
  });
}

function BlockView({ block }: { block: Block }) {
  if (block.type === 'h2') return <h2><Inlines parts={block.parts} /></h2>;
  if (block.type === 'h3') return <h3><Inlines parts={block.parts} /></h3>;
  if (block.type === 'ul') {
    return <ul>{block.items.map((item, index) => <li key={index}><Inlines parts={item} /></li>)}</ul>;
  }
  return <p><Inlines parts={block.parts} /></p>;
}

/** Simplified notice beside a submit button, plus the optional secondary-purpose checkbox. */
export function SimplifiedNotice() {
  const notice = simplifiedNotice();
  return <div className="legal-simplified" lang="es">
    <p className="legal-simplified-title"><strong>{notice.title}</strong></p>
    {notice.blocks.map((block, index) => <BlockView key={index} block={block} />)}
    <p className="legal-document-updated">{notice.updatedLine}</p>
    <label className="legal-secondary-consent">
      <input name="secondaryConsent" type="checkbox" value="on" autoComplete="off" />
      <span>{secondaryPurposeConsentWording}</span>
    </label>
  </div>;
}
