import type { Language } from './site.ts';

export function calendarDateLocale(language: Language | string) {
  return language === 'en' || language.startsWith('en') ? 'en-US' : 'es-ES';
}

export function formatCalendarDate(
  value: string,
  language: Language | string = 'es',
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' },
) {
  return new Date(value).toLocaleDateString(calendarDateLocale(language), { ...options, timeZone: 'UTC' });
}
