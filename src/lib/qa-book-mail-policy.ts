import { createHash, timingSafeEqual } from 'node:crypto';

export const marketingQaOrigin = 'https://qa.humanismoevolutivo.com';
const marketingQaProject = 'prj_54xZriv1qBcJTuNqy8nLoSSB04u1';
const qaDatabaseRefs = new Map([
  ['nywgzeucqbfgvyjfmvgt', 'marketing-staging'],
  ['tavasiesmjhvkwdpdukr', 'education-qa'],
]);

export function qaBookMailConfiguration(env = process.env) {
  const newsletterRef = /^https:\/\/([a-z]{20})\.supabase\.co\/?$/.exec(env.NEWSLETTER_SUPABASE_URL?.trim() ?? '')?.[1];
  return {
    qaProject: env.VERCEL_PROJECT_ID === marketingQaProject,
    qaBranch: env.VERCEL_GIT_COMMIT_REF === 'qa',
    qaNewsletterEnvironment: env.NEWSLETTER_ENVIRONMENT === 'qa',
    database: newsletterRef ? qaDatabaseRefs.get(newsletterRef) ?? 'other' : 'missing-or-invalid',
    databaseMatches: Boolean(newsletterRef && qaDatabaseRefs.has(newsletterRef) &&
      newsletterRef === env.QA_MAIL_SUPABASE_REF?.trim()),
    hasNewsletterCredential: env.NEWSLETTER_SUPABASE_SECRET_KEY?.startsWith('sb_secret_') === true,
  };
}

export function qaBookMailEnvironment(env = process.env) {
  const config = qaBookMailConfiguration(env);
  return config.qaProject && config.qaBranch && config.qaNewsletterEnvironment && config.databaseMatches;
}

export function qaBookMailRecipient(email: string, env = process.env) {
  return (env.QA_MAIL_RECIPIENTS ?? '').split(',').some(address => address.trim().toLowerCase() === email);
}

export function qaMailTokenMatches(provided: string | null, expected: string | undefined) {
  if (!provided || !expected || expected.length < 32 || provided.length > 128) return false;
  return timingSafeEqual(createHash('sha256').update(provided).digest(), createHash('sha256').update(expected).digest());
}

type InvitationChecks = {
  optedIn: boolean;
  localSuppression: boolean | null;
  alreadyRegistered: boolean | null;
  providerSuppression: boolean | null;
};

export function invitationDecision(checks: InvitationChecks): 'noConsent' | 'suppressed' | 'registered' | 'unavailable' | 'eligible' {
  if (!checks.optedIn) return 'noConsent';
  if (checks.localSuppression === true || checks.providerSuppression === true) return 'suppressed';
  if (checks.alreadyRegistered === true) return 'registered';
  if (checks.localSuppression !== false || checks.alreadyRegistered !== false || checks.providerSuppression !== false) return 'unavailable';
  return 'eligible';
}
