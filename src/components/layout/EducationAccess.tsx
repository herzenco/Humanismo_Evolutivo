'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { educationAccess } from '@/lib/site';

type EducationAccess = ReturnType<typeof educationAccess>;
const EducationAccessContext = createContext(educationAccess({}));

export function EducationAccessProvider({ access, children }: { access: EducationAccess; children: ReactNode }) {
  return <EducationAccessContext.Provider value={access}>{children}</EducationAccessContext.Provider>;
}

export function useEducationAccess() {
  return useContext(EducationAccessContext);
}
