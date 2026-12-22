'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { EDUCATION_WAITLIST_URL } from '@/lib/site';

const EducationOriginContext = createContext(EDUCATION_WAITLIST_URL);

export function EducationOriginProvider({ url, children }: { url: string; children: ReactNode }) {
  return <EducationOriginContext.Provider value={url}>{children}</EducationOriginContext.Provider>;
}

export function useEducationOrigin() {
  return useContext(EducationOriginContext);
}
