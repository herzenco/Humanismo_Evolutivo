import Link from '@/components/LocalizedLink';
import type { Block, Inline, LegalDocument } from '@/lib/legal/notices';

function Inlines({ parts }: { parts: Inline[] }) {
  return parts.map((part, index) => {
    if (typeof part === 'string') return part;
    if ('strong' in part) return <strong key={index}>{part.strong}</strong>;
    if ('em' in part) return <em key={index}>{part.em}</em>;
    if ('marker' in part) return <strong key={index} className="legal-marker">{part.marker}</strong>;
    return <Link key={index} href={part.href}>{part.link}</Link>;
  });
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return blocks.map((block, index) => {
    if (block.type === 'h2') return <h2 key={index}><Inlines parts={block.parts} /></h2>;
    if (block.type === 'h3') return <h3 key={index}><Inlines parts={block.parts} /></h3>;
    if (block.type === 'ul') {
      return <ul key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}><Inlines parts={item} /></li>)}</ul>;
    }
    return <p key={index}><Inlines parts={block.parts} /></p>;
  });
}

export function LegalArticle({ document }: { document: LegalDocument }) {
  return <article lang="es" className="legal-document container mx-auto max-w-4xl px-4 py-16">
    <header>
      <h1>{document.title}</h1>
      {document.subtitle.map(line => <p key={line} className="legal-document-kicker">{line}</p>)}
      <p className="legal-document-updated">{document.updatedLine}</p>
    </header>
    <Blocks blocks={document.blocks} />
  </article>;
}
