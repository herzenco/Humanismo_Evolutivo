'use client';
import { useState } from 'react';
import { SimplifiedNotice } from '@/components/legal/SimplifiedNotice';
import { useSpanishFieldValidation } from '@/hooks/useSpanishFieldValidation';
import { useLanguage } from '@/contexts/LanguageContext';
import { CONTACT_SUBJECT_MAX_LENGTH } from '@/lib/contact';

const categories = ['Cursos', 'Visitas', 'Prensa', 'Información institucional'];

export default function ContactForm() {
  const { language } = useLanguage();
  const en = language === 'en';
  const fields = useSpanishFieldValidation();
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [subjectTooLong, setSubjectTooLong] = useState(false);
  const subjectPrefix = category ? `[${category}] ` : '';
  const subjectLimit = CONTACT_SUBJECT_MAX_LENGTH - subjectPrefix.length;
  const subjectAttributes = fields.attributes('subject');
  const label = {
    name: en ? 'Name' : 'Nombre',
    email: en ? 'Email' : 'Correo electrónico',
    phone: en ? 'Phone (optional)' : 'Teléfono (opcional)',
    subject: en ? 'Subject' : 'Asunto',
    message: en ? 'Message' : 'Mensaje',
    consent: en ? 'I agree to be contacted about this message.' : 'Acepto que me contacten sobre este mensaje.',
    send: en ? 'Send message' : 'Enviar mensaje',
    sending: en ? 'Sending…' : 'Enviando…',
    sent: en ? 'Thank you. We received your message.' : 'Gracias. Recibimos tu mensaje.',
    title: en ? 'Write to us' : 'Escríbenos',
  };
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!fields.validate(form, ['name', 'email', 'subject', 'message', 'consent'])) return;
    const data = new FormData(form);
    const subject = String(data.get('subject')).trim();
    if (subject.length > subjectLimit) {
      setSubjectTooLong(true);
      const subjectInput = form.elements.namedItem('subject');
      if (subjectInput instanceof HTMLInputElement) subjectInput.focus();
      return;
    }
    const fallbackError = en ? 'We could not send your message. Please try again.' : 'No pudimos enviar tu mensaje. Intenta de nuevo.';
    setStatus('sending');
    setError('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept-Language': language },
        body: JSON.stringify({
          website: data.get('website'),
          name: data.get('name'),
          email: data.get('email'),
          phone: data.get('phone') || '',
          subject: subjectPrefix + subject,
          message: data.get('message'),
          consent: data.get('consent') === 'on',
          secondaryConsent: data.get('secondaryConsent') === 'on',
          locale: en ? 'en' : 'es',
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setStatus('error');
        setError(typeof result.error === 'string' ? result.error : fallbackError);
        return;
      }
      form.reset();
      setCategory('');
      setStatus('sent');
    } catch {
      setStatus('error');
      setError(fallbackError);
    }
  }
  return <form id="formulario" className="portal-admin-form" noValidate onSubmit={onSubmit} aria-label={label.title}>
    <div className="sr-only" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
    <h2 className="font-heading text-3xl font-light text-navy-dark">{label.title}</h2>
    <label>{label.name}<input name="name" {...fields.attributes('name')} aria-label={label.name} required maxLength={120} autoComplete="name" />{fields.feedback('name')}</label>
    <label>{label.email}<input name="email" {...fields.attributes('email')} aria-label={label.email} type="email" required maxLength={254} autoComplete="email" />{fields.feedback('email')}</label>
    <label>{label.phone}<input name="phone" aria-label={label.phone} type="tel" maxLength={40} autoComplete="tel" /></label>
    <label>Categoría (opcional)
      <select name="category" value={category} onChange={event => {
        setCategory(event.currentTarget.value);
        setSubjectTooLong(false);
      }}>
        <option value="">Sin categoría</option>
        {categories.map(value => <option key={value}>{value}</option>)}
      </select>
    </label>
    <label>{label.subject}
      <input
        name="subject"
        {...subjectAttributes}
        aria-label={label.subject}
        aria-invalid={subjectTooLong || subjectAttributes['aria-invalid']}
        aria-describedby={subjectTooLong ? 'contact-subject-limit' : subjectAttributes['aria-describedby']}
        required
        maxLength={subjectLimit}
        onChange={() => setSubjectTooLong(false)}
      />
      {subjectTooLong ? <span id="contact-subject-limit" role="alert">Máximo {subjectLimit} caracteres.</span> : fields.feedback('subject')}
    </label>
    <label>{label.message}<textarea name="message" {...fields.attributes('message')} aria-label={label.message} required maxLength={5000} rows={6} />{fields.feedback('message')}</label>
    <label className="portal-review-confirm"><input name="consent" {...fields.attributes('consent')} aria-label={label.consent} type="checkbox" required /><span>{label.consent}</span></label>
    {fields.feedback('consent')}
    <SimplifiedNotice />
    <button className="design-button" type="submit" disabled={status === 'sending'}>{status === 'sending' ? label.sending : label.send}</button>
    {status === 'sent' ? <p role="status">{label.sent}</p> : null}
    {error ? <p role="alert">{error}</p> : null}
  </form>;
}
