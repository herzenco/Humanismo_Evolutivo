import { z } from 'zod';
import { secondaryConsent } from './secondary-consent.ts';

export const CONTACT_SUBJECT_MAX_LENGTH = 160;

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().trim().toLowerCase().max(254),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  subject: z.string().trim().min(1).max(CONTACT_SUBJECT_MAX_LENGTH),
  message: z.string().trim().min(1).max(5000),
  consent: z.literal(true),
  secondaryConsent: z.boolean().optional(),
  locale: z.enum(['es', 'en']),
});

export type ContactInput = z.infer<typeof contactSchema>;

export function contactSecondaryConsent(input: { secondaryConsent?: boolean }) {
  return secondaryConsent(input.secondaryConsent);
}
