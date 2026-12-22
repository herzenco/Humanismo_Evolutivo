'use client';

import { type ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';
import SkipLink from './SkipLink';
import { useEducationOrigin } from './EducationOrigin';

export default function PageWrapper({ children, showFooterNewsletter = true }: { children: ReactNode; showFooterNewsletter?: boolean }) {
  const educationUrl = useEducationOrigin();
  return <div className="min-h-screen flex flex-col"><SkipLink /><Header educationUrl={educationUrl} /><main id="contenido-principal" tabIndex={-1} className="site-main flex-grow">{children}</main><Footer showNewsletter={showFooterNewsletter} educationUrl={educationUrl} /></div>;
}
