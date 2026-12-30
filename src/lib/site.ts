import { qaGateEnabled } from './qa-enabled.ts';

export const SITE_URL = 'https://humanismoevolutivo.com';
export const QA_MARKETING_ORIGIN = 'https://qa.humanismoevolutivo.com';
export const EDUCATION_WAITLIST_URL = 'https://educacion.humanismoevolutivo.com/';
export const QA_EDUCATION_SIGN_IN_URL = 'https://qa-educacion.humanismoevolutivo.com/auth';
export const CONTACT_PHONE = '+52 998 404 3755';
export const CONTACT_WHATSAPP = 'https://wa.me/529984043755';
export const GARDEN_LOCATION = 'Jardín de la Filosofía, Parque Cancún';
export const GARDEN_VISIT = {
  location: 'Parque Cancún, Área de Protección de Flora y Fauna Manglares de Nichupté',
  hours: '',
  access: 'Entrada gratuita',
};
export const COURSE_TITLE = 'Cursos de Filosofía y Antropología en Cancún';
export const SITE_NAME = 'Humanismo Evolutivo';
export type Language = 'es' | 'en';
export const languages: Language[] = ['es', 'en'];
export function isLanguage(value: string): value is Language {
  return value === 'es' || value === 'en';
}
export function unlocalizedPath(path: string) {
  return path.replace(/^\/(en|es)(?=\/|\?|#|$)/, '') || '/';
}
export function localizedPath(path: string, language: Language) {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  const clean = unlocalizedPath(path);
  return language === 'en' ? `/en${clean === '/' ? '' : clean}` : clean;
}
export function siteOrigin(env: Record<string, string | undefined> = process.env) {
  return qaGateEnabled(env) ? QA_MARKETING_ORIGIN : SITE_URL;
}
export function educationAccess(env: Record<string, string | undefined> = process.env) {
  const portalOpen = qaGateEnabled(env);
  return {
    portalOpen,
    url: portalOpen ? QA_EDUCATION_SIGN_IN_URL : EDUCATION_WAITLIST_URL,
  };
}
export function absoluteUrl(path: string, language: Language = 'es') {
  return new URL(localizedPath(path, language), siteOrigin()).href.replace(/\/$/, '');
}
