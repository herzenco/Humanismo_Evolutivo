import { absoluteUrl, type Language } from '@/lib/site';

export default function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\u003c') }} />;
}

export function WebPageJsonLd({ title, description, path, language }: {
  title: string;
  description: string;
  path: string;
  language: Language;
}) {
  return <JsonLd data={{
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: absoluteUrl(path, language),
    inLanguage: language,
  }} />;
}
