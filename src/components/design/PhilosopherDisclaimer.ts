import { createElement, type ReactNode } from 'react';
import type { Language } from '@/lib/site';

/** One place for the animated-philosopher disclaimer. Edit these two strings to change it everywhere. */
export const philosopherDisclaimerCopy = {
  es: 'Los personajes animados son una interpretación creativa; lo que dicen no representa los puntos de vista ni las opiniones de Platón, Aristóteles ni Sócrates.',
  en: 'The animated characters are a creative interpretation; what they say does not represent the views or opinions of Plato, Aristotle or Socrates.',
} as const satisfies Record<Language, string>;

const philosopherName = /Plat[oó]n|Aristot[eé]les|S[oó]crates|\bPlato\b|\bAristotle\b|\bSocrates\b/i;

export function mentionsPhilosophers(text: string) {
  return philosopherName.test(text);
}

type Props = {
  language: Language;
  tone?: 'plain' | 'onDark';
};

export function PhilosopherDisclaimer({ language, tone = 'plain' }: Props): ReactNode {
  return createElement(
    'p',
    {
      className: tone === 'onDark' ? 'philosopher-disclaimer philosopher-disclaimer-on-dark' : 'philosopher-disclaimer',
      role: 'note',
    },
    philosopherDisclaimerCopy[language],
  );
}
