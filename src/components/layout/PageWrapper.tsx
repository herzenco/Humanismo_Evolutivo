'use client';

import { type ReactNode } from 'react';
import WelcomeVideoOverlay from '@/components/home/WelcomeVideoOverlay';
import Header from './Header';
import Footer from './Footer';
import SkipLink from './SkipLink';
import { useEducationAccess } from './EducationAccess';

export default function PageWrapper({ children, showFooterNewsletter = true }: { children: ReactNode; showFooterNewsletter?: boolean }) {
  const { url: educationUrl } = useEducationAccess();
  return (
    <div className="min-h-screen flex flex-col">
      <SkipLink />
      <Header educationUrl={educationUrl} />
      <WelcomeVideoOverlay />
      <main id="contenido-principal" tabIndex={-1} className="site-main flex-grow">{children}</main>
      <Footer showNewsletter={showFooterNewsletter} educationUrl={educationUrl} />
    </div>
  );
}
