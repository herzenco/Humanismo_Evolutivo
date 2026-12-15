import { createHash, timingSafeEqual } from 'node:crypto';

export const marketingQaOrigin = 'https://qa.humanismoevolutivo.com';
const marketingQaProject = 'prj_54xZriv1qBcJTuNqy8nLoSSB04u1';

export function qaBookMailEnvironment(env = process.env) {
  const ref = env.QA_MAIL_SUPABASE_REF;
  return env.VERCEL_PROJECT_ID === marketingQaProject && env.VERCEL_GIT_COMMIT_REF === 'qa' &&
    env.NEWSLETTER_ENVIRONMENT === 'qa' && Boolean(ref && /^[a-z]{20}$/.test(ref) &&
      env.NEWSLETTER_SUPABASE_URL?.replace(/\/$/, '') === `https://${ref}.supabase.co`);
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
