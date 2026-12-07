"use client";

import { useSpanishFieldValidation } from '@/hooks/useSpanishFieldValidation';
import BooksIntro from "@/components/design/BooksIntro";
import { Download, BookOpen } from 'lucide-react';
import Link from '@/components/LocalizedLink';
import type { Book } from '@/data/books';
import PageWrapper from "@/components/layout/PageWrapper";
import { useLanguage } from '@/contexts/LanguageContext';
import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { sanitizeForAnalytics } from '@/lib/validation';
import { downloadBook } from '@/lib/download-book';
import { SimplifiedNotice } from '@/components/legal/SimplifiedNotice';
import { z } from 'zod';
import { bookForLanguage } from '@/lib/book-english';

const Libros = ({ books }: { books: Book[] }) => {
  const { t, language } = useLanguage();
  const displayBooks = books.map(book => bookForLanguage(book, language, t));
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const fields = useSpanishFieldValidation();
  const [formData, setFormData] = useState({
    name: '',
    email: ''
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const requestedBook = new URLSearchParams(window.location.search).get('descargar');
    if (requestedBook && books.some(book => book.id === requestedBook && book.downloadAvailable)) {
      setSelectedBook(requestedBook);
      setIsDialogOpen(true);
    }
  }, [books]);

  const handleDownload = (bookId: string) => {
    setSelectedBook(bookId);
    setSubmitError('');
    setIsDialogOpen(true);
    (window as any).dataLayer?.push({
      event: 'download_book_click',
      book_id: bookId,
      location: 'libros_page'
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError('');
    const form = e.currentTarget;
    if (!fields.validate(form, ['name', 'email'])) return;
    const website = String(new FormData(form).get('website') ?? '');
    const secondaryConsent = new FormData(form).get('secondaryConsent') === 'on';
    setIsSubmitting(true);

    try {
      const book = books.find(b => b.id === selectedBook);
      if (!book?.downloadAvailable) return;

      const download = await downloadBook({
        bookId: book.id, language, ...formData, website, secondaryConsent,
        ...(book.managed ? { managed: { url: language === 'en' ? book.pdfUrlEn || book.pdfUrl : book.pdfUrl, title: book.title } } : {}),
      });
      window.dataLayer?.push({
        event: 'download_book_submit',
        book_id: selectedBook,
        book_title: sanitizeForAnalytics(download.title),
        location: 'libros_page',
      });
      setIsSubmitted(true);

      setTimeout(() => {
        setIsSubmitted(false);
        setIsDialogOpen(false);
        setFormData({ name: '', email: '' });
        setSelectedBook(null);
      }, 3000);

    } catch (error) {
      console.error('Error submitting form:', error);
      setSubmitError(error instanceof z.ZodError ? error.issues[0].message : t('download.error'));
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <PageWrapper>
      {/* Sophisticated Hero Section */}
      <BooksIntro bookCount={books.length} />

      {/* Premium Books Grid */}
      <section id="obras" className="design-book-list">
        <div className="design-content-width">
          <div className="design-section-heading"><span className="design-eyebrow">{language === 'es' ? 'LAS OBRAS' : 'THE BOOKS'}</span><h2>{language === 'es' ? 'Un camino a través de la lectura' : 'A journey through reading'}</h2></div>
          {displayBooks.map((book, index) => <article className="design-book-row" key={book.id}>
            <Link href={`/libros/${book.id}`} className="design-book-cover" aria-label={book.title}><img src={book.coverImage} alt={book.title} loading="lazy" /></Link>
            <div className="design-book-body"><span className="design-eyebrow">{String(book.collectionNumber ?? index + 1).padStart(2, '0')} · {book.keywords[0]}</span><h2><Link href={`/libros/${book.id}`}>{book.title}</Link></h2><p className="design-book-subtitle">{book.subtitle}</p><p>{book.excerpt}</p><div className="design-tags">{book.keywords.slice(0, 3).map(keyword => <span key={keyword}>{keyword}</span>)}</div><div className="design-actions"><Link href={`/libros/${book.id}`} className="design-button">{language === 'es' ? 'Explorar el libro' : 'Explore the book'} <BookOpen size={18} /></Link>{book.downloadAvailable ? <button type="button" className="design-button design-button-outline" onClick={() => handleDownload(book.id)}><Download size={18} />{language === 'es' ? 'Descargar libro (PDF)' : 'Download book (PDF)'}</button> : null}</div></div>
          </article>)}
        </div>
      </section>


      <Dialog open={isDialogOpen} onOpenChange={(open) => {
          if (!open) {
            fields.clear();
            setSubmitError('');
          }
          setIsDialogOpen(open);
        }}>
        <DialogContent className="sm:max-w-md" aria-describedby="download-description">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl font-heading">
              {isSubmitted
                ? (language === 'es' ? '¡Gracias!' : 'Thank you!')
                : (selectedBook && books.find(b => b.id === selectedBook)?.title
                    ? `${language === 'es' ? 'Descargar' : 'Download'} ${books.find(b => b.id === selectedBook)?.title}`
                    : (language === 'es' ? 'Descargar Libro' : 'Download Book'))}
            </DialogTitle>
            <div className="text-center" id="download-description">
              {isSubmitted ? (
                <div className="flex flex-col items-center py-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-green-600">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  </div>
                  <p className="text-lg">
                    {language === 'es'
                      ? 'Tu descarga comenzará en unos segundos.'
                      : 'Your download will start in a few seconds.'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {language === 'es'
                      ? 'Si la descarga no inicia automáticamente, verifica tu carpeta de descargas.'
                      : 'If the download doesn\'t start automatically, check your downloads folder.'}
                  </p>
                </div>
              ) : (
                <p className="mt-2">
                  {selectedBook && books.find(b => b.id === selectedBook)?.title
                    ? (language === 'es'
                        ? `Completa el formulario para descargar ${books.find(b => b.id === selectedBook)?.title}.`
                        : `Complete the form to download ${books.find(b => b.id === selectedBook)?.title}.`)
                    : (language === 'es'
                        ? 'Completa el formulario para descargar.'
                        : 'Complete the form to download.')}
                </p>
              )}
            </div>
          </DialogHeader>

          {!isSubmitted && (
            <form noValidate onSubmit={handleSubmit}>
              <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <label htmlFor="name" className="text-sm font-medium">
                    {language === 'es' ? 'Nombre completo' : 'Full name'}
                  </label>
                  <Input
                    id="name"
                    name="name"
                    {...fields.attributes('name')}
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder={language === 'es' ? 'Tu nombre' : 'Your name'}
                    required
                  />
                  {fields.feedback('name')}
                </div>
                <div className="grid gap-2">
                  <label htmlFor="email" className="text-sm font-medium">
                    {language === 'es' ? 'Correo electrónico' : 'Email'}
                  </label>
                  <Input
                    id="email"
                    name="email"
                    {...fields.attributes('email')}
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder={language === 'es' ? 'correo@ejemplo.com' : 'email@example.com'}
                    required
                  />
                  {fields.feedback('email')}
                </div>
                {submitError ? <p role="alert" className="text-sm text-center text-destructive">{submitError}</p> : null}
              </div>
              <SimplifiedNotice />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => { fields.clear(); setIsDialogOpen(false); }} disabled={isSubmitting}>
                  {language === 'es' ? 'Cancelar' : 'Cancel'}
                </Button>
                <Button type="submit" className="bg-gold hover:bg-gold-dark text-navy-dark" disabled={isSubmitting}>
                  {isSubmitting ? (language === 'es' ? 'Descargando...' : 'Downloading...') : (language === 'es' ? 'Descargar Libro' : 'Download Book')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </PageWrapper>
  );
};

export default Libros;
