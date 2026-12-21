import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import PageWrapper from '@/components/layout/PageWrapper';
import { getQaEditorialPages } from '@/lib/editorial-pages';
import { QA_MARKETING_ORIGIN } from '@/lib/site';
import { resourceSlug } from '@/lib/qa-resource-contract';
import { pageMetadata } from '@/lib/seo';

type Props = { params: Promise<{ lang: string; slug: string }> };

async function findPage({ lang, slug }: Awaited<Props['params']>) {
  if (lang !== 'es' || !resourceSlug.safeParse(slug).success) notFound();
  const page = (await getQaEditorialPages()).find(entry => entry.slug === slug);
  if (!page) notFound();
  return page;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await findPage(await params);
  const path = `/paginas/${page.slug}`;
  const url = new URL(path, QA_MARKETING_ORIGIN).href;
  const metadata = pageMetadata({
    title: page.seoTitle ?? page.title,
    description: page.seoDescription ?? page.summary.slice(0, 160),
    path,
    language: 'es',
    image: page.cover ? new URL(page.cover, QA_MARKETING_ORIGIN).href : undefined,
    index: false,
    localized: false,
  });
  return {
    ...metadata,
    alternates: { canonical: url },
    openGraph: { ...metadata.openGraph, url },
  };
}

export default async function EditorialPage({ params }: Props) {
  const page = await findPage(await params);
  return (
    <PageWrapper>
      <article>
        <header className="bg-gradient-to-br from-navy-dark via-navy to-navy-light py-20 text-white md:py-28">
          <div className="container mx-auto px-6">
            <div className="mx-auto max-w-4xl">
              <h1 className="text-balance font-heading text-5xl font-light leading-tight md:text-7xl">{page.title}</h1>
              <p className="mt-7 max-w-3xl text-xl font-light leading-relaxed text-white/80 md:text-2xl">{page.summary}</p>
            </div>
          </div>
        </header>
        <div className="bg-white py-16 md:py-24">
          <div className="container mx-auto px-6">
            <div className="mx-auto max-w-4xl">
              {page.cover && (
                <figure className="relative mb-14 aspect-[16/9] overflow-hidden rounded-3xl bg-cream-light shadow-2xl">
                  <Image src={page.cover} alt={page.coverAlt ?? ''} fill unoptimized
                    sizes="(max-width: 896px) 100vw, 896px" className="object-cover" />
                </figure>
              )}
              <div className="resource-prose whitespace-pre-line">
                {page.body.split(/\r?\n\s*\r?\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </div>
            </div>
          </div>
        </div>
      </article>
    </PageWrapper>
  );
}
