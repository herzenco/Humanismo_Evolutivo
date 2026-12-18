'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown, GraduationCap, Menu, Search, Shield, X } from 'lucide-react';
import Link from '@/components/LocalizedLink';
import { EDUCATION_WAITLIST_URL, unlocalizedPath } from '@/lib/site';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAdmin } from '@/hooks/useAdmin';
import { EN_ENABLED } from '@/lib/release-flags';

function ResourcesNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const { t, language } = useLanguage();
  const es = language === 'es';
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const links = [
    [t('nav.books'), '/libros'],
    ['Videos', '/videos'],
    ['Podcasts', '/podcasts'],
    [es ? 'Revista' : 'Magazine', '/resources'],
    [es ? 'Boletín' : 'Newsletter', '/boletin'],
    [es ? 'Preguntas' : 'Questions', '/51preguntas'],
  ];

  return <details
    ref={disclosure}
    className="site-resources-nav"
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.open = false;
      trigger.current?.focus();
    }}
  >
    <summary ref={trigger}>{es ? 'Recursos' : 'Resources'}<ChevronDown size={16} aria-hidden="true" /></summary>
    <ul>{links.map(([label, href]) => <li key={href}>
      <Link href={href} onClick={() => {
        if (disclosure.current) disclosure.current.open = false;
        onNavigate?.();
      }}>{label}</Link>
    </li>)}</ul>
  </details>;
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = unlocalizedPath(usePathname());
  const { t, language } = useLanguage();
  const { isAdmin } = useAdmin();
  const toggle = useRef<HTMLButtonElement>(null);
  const links = [
    [t('nav.author'), '/autor'], [t('nav.events'), '/eventos'],
    [t('nav.vision'), '/vision'], [language === 'es' ? 'Jardines' : 'Gardens', '/jardines'],
    [language === 'es' ? 'Contacto' : 'Contact', '/contacto'],
    [language === 'es' ? 'Clases' : 'Classes', '/clases'],
  ];
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);
  return <header className="site-header">
    <div className="site-header-inner">
      <Link href="/" className="site-brand" aria-labelledby="site-header-wordmark" onClick={() => setOpen(false)}>
        <img src="/brand/humanismo-evolutivo-transparent.webp" alt="Humanismo Evolutivo Transpersonal" width="375" height="640" className="site-brand-logo" />
        <span id="site-header-wordmark" className="site-brand-wordmark"><span className="site-brand-name">Humanismo Evolutivo</span><span className="site-brand-caption">Transpersonal</span></span>
      </Link>
      <nav aria-label={language === 'es' ? 'Principal' : 'Main navigation'} className="site-desktop-nav">
        {links.map(([label, href]) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>)}
        <ResourcesNavigation />
      </nav>
      <div className="site-header-actions">
        <Link className="site-icon-button" href="/buscar" aria-label={language === 'es' ? 'Buscar' : 'Search'}><Search size={19} /></Link>
        {EN_ENABLED ? <LanguageToggle /> : null}
        {<Link href={EDUCATION_WAITLIST_URL} aria-label="Portal educativo" className="site-portal-button"><GraduationCap size={19} /><span>{language === 'es' ? 'Portal educativo' : 'Education portal'}</span></Link>}
        {isAdmin ? <Link className="site-icon-button" href="/admin" aria-label="Administración"><Shield size={18} /></Link> : null}
        <button ref={toggle} className="site-icon-button site-menu-toggle" type="button" aria-expanded={open} aria-controls="site-mobile-nav" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen(value => !value)}>{open ? <X /> : <Menu />}</button>
      </div>
    </div>
    {open ? <nav id="site-mobile-nav" className="site-mobile-nav" aria-label="Menú principal">
      <Link className="site-mobile-search" href="/buscar" onClick={() => setOpen(false)}><Search size={19} aria-hidden="true" />{language === 'es' ? 'Buscar' : 'Search'}</Link>
      {links.map(([label, href]) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>)}
      <ResourcesNavigation onNavigate={() => setOpen(false)} />
      {<Link href={EDUCATION_WAITLIST_URL} onClick={() => setOpen(false)}><GraduationCap size={19} />{language === 'es' ? 'Portal educativo' : 'Education portal'}</Link>}
    </nav> : null}
  </header>;
}
