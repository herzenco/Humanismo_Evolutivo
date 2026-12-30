import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight, ChevronDown, MessagesSquare } from 'lucide-react';
import Link from '@/components/LocalizedLink';
import PageWrapper from '@/components/layout/PageWrapper';
import QuestionText from '@/components/questions/QuestionText';
import QuestionStructuredData from '@/components/questions/QuestionStructuredData';
import { PhilosopherDisclaimer, mentionsPhilosophers } from '@/components/design/PhilosopherDisclaimer';
import { publishedQuestions, questionPath } from '@/data/questions';
import { getQuestions } from '@/lib/qa-resources';
import { pageMetadata } from '@/lib/seo';
import { absoluteUrl, isLanguage, type Language } from '@/lib/site';

const descriptions: Record<Language, string> = {
  es: 'Las 51 preguntas del Humanismo Evolutivo: un espacio para explorar la conciencia, la vida y nuestra relación con el mundo, una pregunta a la vez.',
  en: 'The 51 questions of Evolutionary Humanism: a space to explore consciousness, life, and our relationship with the world, one question at a time.',
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  const hasContent = publishedQuestions(await getQuestions()).length > 0;
  return pageMetadata({
    title: lang === 'en' ? 'The 51 questions' : 'Las 51 preguntas',
    description: descriptions[lang],
    path: '/51preguntas',
    language: lang,
    index: hasContent,
  });
}

export default async function QuestionsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  const en = lang === 'en';
  const source = await getQuestions();
  const published = publishedQuestions(source);
  const translations = new Map(source.map(question => [question.number, question.titleEn]));
  const titleFor = (number: number, title: string) => en ? translations.get(number) ?? title : title;
  return <PageWrapper>
    {published.length > 0 ? <QuestionStructuredData data={{ '@context': 'https://schema.org', '@type': 'ItemList', name: en ? 'The 51 questions' : 'Las 51 preguntas', numberOfItems: published.length, itemListElement: published.map((question, index) => ({ '@type': 'ListItem', position: index + 1, name: titleFor(question.number, question.title), url: absoluteUrl(questionPath(question), lang) })) }} /> : null}
    <section className="questions-hero" aria-label="Introducción"><div className="design-content-width"><Link href="/#s5" className="questions-back">{en ? 'Home / The 51 questions' : 'Inicio / Las 51 preguntas'}</Link><span className="design-eyebrow">{en ? 'ASK · REFLECT · UNDERSTAND' : 'PREGUNTAR · REFLEXIONAR · COMPRENDER'}</span><h1>{en ? <>The <em>51 questions</em></> : <>Las <em>51 preguntas</em></>}</h1><p>{descriptions[lang]}</p><p>{en ? 'These questions are part of ' : 'Estas preguntas se integran en '}<em>Introducción al Pensamiento Filosófico del Humanismo Evolutivo Transpersonal</em>{en ? ', which is in editorial preparation.' : ', en preparación editorial.'}</p>
      <a href="#coleccion" className="design-button design-button-gold mt-6">Ver la colección <ChevronDown size={18} aria-hidden="true" /></a>
    </div></section>
    <section id="coleccion" className="questions-directory" aria-labelledby="coleccion-titulo"><div className="design-content-width">
      <div className="design-section-heading"><h2 id="coleccion-titulo">Colección de preguntas</h2><p>{en ? 'Expand a question to preview its answer.' : 'Abre una pregunta para leer el comienzo de su respuesta.'}</p></div>
      {published.some(question => mentionsPhilosophers((question.sections.find(section => section.kind === 'narration') ?? question.sections[0])?.paragraphs.find(paragraph => paragraph.trim()) ?? '')) ? <PhilosopherDisclaimer language={lang} /> : null}
      {published.length > 0 ? <ol className="questions-list" aria-label={en ? 'The 51 questions' : 'Las 51 preguntas'}>{published.map(question => {
        const title = titleFor(question.number, question.title);
        const response = question.sections.find(section => section.kind === 'narration') ?? question.sections[0];
        const excerpt = response?.paragraphs.find(paragraph => paragraph.trim()) ?? '';
        return <li key={question.number}>
          <details name="questions" className="question-drawer">
            <summary>
              <span className="questions-number" aria-hidden="true">{String(question.number).padStart(2, '0')}</span>
              <h3>{title}</h3>
              <ChevronDown size={22} aria-hidden="true" />
            </summary>
            <div className="question-drawer-content">
              <p><QuestionText>{excerpt}</QuestionText></p>
              <Link href={questionPath(question)} className="design-button design-button-outline" aria-label={`${en ? 'Read more' : 'Leer más'}: ${title}`}>
                {en ? 'Read more' : 'Leer más'}<ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </details>
        </li>;
      })}</ol> : <div className="questions-empty"><MessagesSquare size={44} strokeWidth={1.3} aria-hidden="true" /><h3>{en ? 'A space for the great questions' : 'Un espacio para las grandes preguntas'}</h3><p>{en ? 'We will soon share the 51 questions and their reflections. Each one will have its own space to read, understand, and go deeper.' : 'Próximamente compartiremos las 51 preguntas y sus reflexiones. Cada una tendrá su propio espacio para leer, comprender y profundizar.'}</p><Link href="/#s5" className="design-button design-button-outline">{en ? 'Back to home' : 'Volver al inicio'}<ArrowRight size={18} /></Link></div>}
    </div></section>
  </PageWrapper>;
}
