/**
 * Values the legal adviser left open. null is unresolved: the pages show a
 * visible marker, or omit the passage, and never invent a value.
 * The owner fills these in; do not guess.
 */
export const legalPlaceholders = {
  /** "A.C./ S.C." — one constant for the integral and simplified notices. */
  legalForm: null as string | null,
  /** Domicilio para oír y recibir todo tipo de notificaciones. */
  notificationAddress: null as string | null,
  rfc: null as string | null,
  /** Examples after "Información profesional o académica ... como:". */
  professionalOrAcademicData: null as string | null,
  /**
   * "Datos sensibles (pendiente)" and the simplified-notice sentence.
   * null renders nothing.
   */
  sensitiveData: null as string | null,
  /** The integral notice supplies no "Última actualización" date. */
  integralNoticeUpdatedAt: null as string | null,
};

/**
 * Passages marked CHECAR in the integral notice. false omits them.
 * Do not turn these on without a decision from the owner.
 */
export const legalFlags = {
  /** Underlined phrase in section VII about data of third parties in Mexico and abroad. */
  thirdPartyDataSources: false,
  /** Paragraph about links to third-party sites. */
  thirdPartySiteLinks: false,
  /** Cookies and traffic-data paragraph, including the list of data. */
  cookiesParagraph: false,
};

/** Dates that the supplied texts already decide. */
export const legalDates = {
  simplifiedNotice: '30 de noviembre del 2026',
  terms: 'noviembre de 2026',
} as const;

export const PRIVACY_PATH = '/aviso-de-privacidad';
export const TERMS_PATH = '/terminos';

export function pendingMarker(label: string) {
  return `[PENDIENTE: ${label}]`;
}

export const legalMarkers = {
  legalForm: pendingMarker('forma jurídica'),
  notificationAddress: pendingMarker('domicilio para oír y recibir notificaciones'),
  rfc: pendingMarker('RFC'),
  professionalOrAcademicData: pendingMarker('información profesional o académica'),
  integralNoticeUpdatedAt: pendingMarker('última actualización'),
} as const;

export function resolvedOrMarker(value: string | null, marker: string) {
  return value && value.trim() ? value.trim() : marker;
}
