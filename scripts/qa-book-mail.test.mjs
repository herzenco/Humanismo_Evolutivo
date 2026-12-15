import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { qaBookMailEnvironment, qaBookMailRecipient } from '../src/lib/qa-book-mail-policy.ts';

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    const mocks = {
      'server-only': 'export {}',
      '@/lib/newsletter-resend': 'export const resendRequest = (...args) => globalThis.testQaResend(...args);',
      '@/lib/supabase/newsletter': 'export const createNewsletterClient = () => null;',
    };
    if (Object.hasOwn(mocks, specifier)) return { url: `data:text/javascript,${mocks[specifier]}`, shortCircuit: true };
    if (specifier.startsWith('@/lib/')) return nextResolve(`../src/${specifier.slice(2)}.ts`, { ...context, parentURL: import.meta.url });
    return nextResolve(specifier, context);
  },
});
const { runQaBookInvitations } = await import('../src/lib/qa-book-mail.ts');
hooks.deregister();

const email = 'test-reader@example.test';
const env = {
  VERCEL_PROJECT_ID: 'prj_54xZriv1qBcJTuNqy8nLoSSB04u1', VERCEL_GIT_COMMIT_REF: 'qa',
  NEWSLETTER_ENVIRONMENT: 'qa', QA_MAIL_SUPABASE_REF: 'nywgzeucqbfgvyjfmvgt',
  NEWSLETTER_SUPABASE_URL: 'https://nywgzeucqbfgvyjfmvgt.supabase.co',
  QA_MAIL_RECIPIENTS: email,
};

test('QA mail requires the dedicated QA project, branch, subscriber database and approved inbox', () => {
  assert.equal(qaBookMailEnvironment(env), true);
  assert.equal(qaBookMailEnvironment({ ...env, VERCEL_PROJECT_ID: 'production-project' }), false);
  assert.equal(qaBookMailEnvironment({ ...env, VERCEL_GIT_COMMIT_REF: 'dev' }), false);
  assert.equal(qaBookMailEnvironment({ ...env, NEWSLETTER_ENVIRONMENT: 'production' }), false);
  assert.equal(qaBookMailEnvironment({ ...env, NEWSLETTER_SUPABASE_URL: 'https://zyxwvutsrqponmlkjihg.supabase.co' }), false);
  assert.equal(qaBookMailEnvironment({ ...env, QA_MAIL_SUPABASE_REF: 'zyxwvutsrqponmlkjihg', NEWSLETTER_SUPABASE_URL: 'https://zyxwvutsrqponmlkjihg.supabase.co' }), false);
  assert.equal(qaBookMailRecipient(email, env), true);
  assert.equal(qaBookMailRecipient('unapproved@example.test', env), false);
});

function simulate(t, opts = {}) {
  const settings = {
    ...env, QA_AMIGOS_INVITATIONS_ENABLED: 'true', QA_AMIGOS_INVITATIONS_MODE: 'send',
    QA_AMIGOS_UNSUBSCRIBE_SECRET: 'synthetic-signature-key-for-this-test', QA_EDUCATION_PUBLISHABLE_KEY: 'sb_publishable_test',
    QA_AQE_MEMBERSHIP_TOKEN: 'fake-membership-token', QA_AMIGOS_LEGAL_NAME: 'Entidad de prueba',
    QA_AMIGOS_LEGAL_ADDRESS: 'Domicilio de prueba',
  };
  const old = Object.fromEntries(Object.keys(settings).map(key => [key, process.env[key]]));
  Object.assign(process.env, settings);
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    delete globalThis.testQaResend;
  });

  let lookups = 0;
  let claimed = false;
  let receipts = 0;
  const sends = [];
  t.mock.method(globalThis, 'fetch', async () => {
    const state = opts.memberSequence?.[lookups++] ?? false;
    return state === 'unavailable' ? new Response('', { status: 503 }) : Response.json(state);
  });
  globalThis.testQaResend = async (path, method, content, idempotencyKey) => {
    if (method === 'GET') return new Response(null, { status: opts.providerSuppressed ? 200 : 404 });
    sends.push({ path, content, idempotencyKey });
    return new Response(null, { status: 200 });
  };
  const candidate = { id: 'c6be9640-ec03-4c38-bb3a-6739285cc9e9', email, book_title: 'Libro de prueba', kind: 'invite' };
  const db = { from(table) {
    let update;
    const query = {
      select: () => query, eq: () => query, is: () => query, order: () => query,
      update: values => { update = values; return query; },
      limit: async () => ({ data: claimed ? [] : [candidate] }),
      maybeSingle: async () => {
        if (table === 'book_download_contacts') return { data: { secondary_consent: opts.consent ?? true, name: 'Amiga' } };
        if (table === 'qa_amigos_mail_suppression') return { data: opts.suppressed ? { email } : null };
        if (table === 'newsletter_subscriptions') return { data: opts.newsletterOptOut ? { status: 'unsubscribed' } : null };
        if (table === 'qa_amigos_mail_controls') return { data: { may_send: !opts.paused } };
        if (table === 'qa_book_mail' && update?.attempted_at && !claimed) {
          claimed = true;
          return { data: { id: candidate.id } };
        }
        throw new Error('Unexpected query');
      },
      then(resolve) { if (update?.accepted_at) receipts++; resolve({ error: null }); },
    };
    return query;
  } };
  return { db, sends, hasReceipt: () => receipts === 1 };
}

for (const [name, options] of [
  ['already registered', { memberSequence: [true] }],
  ['registered after selection', { memberSequence: [false, true] }],
  ['membership lookup unavailable', { memberSequence: ['unavailable'] }],
  ['receiving address opted out', { suppressed: true }],
  ['newsletter opt-out', { newsletterOptOut: true }],
  ['provider suppressed address', { providerSuppressed: true }],
  ['consent not granted', { consent: false }],
  ['campaign paused', { paused: true }],
]) {
  test(`invitation worker makes zero send requests when ${name}`, async t => {
    const sim = simulate(t, options);
    await runQaBookInvitations(sim.db, false);
    assert.deepEqual(sim.sends, []);
  });
}

test('dry-run sends nothing and the live test claims a qualified address once with one-click headers', async t => {
  const sim = simulate(t);
  assert.equal((await runQaBookInvitations(sim.db, true)).eligible, 1);
  assert.equal(sim.sends.length, 0);
  assert.equal((await runQaBookInvitations(sim.db, false)).accepted, 1);
  assert.equal((await runQaBookInvitations(sim.db, false)).accepted, 0);
  assert.equal(sim.sends.length, 1);
  assert.equal(sim.hasReceipt(), true);
  assert.deepEqual(sim.sends[0].content.to, [email]);
  assert.match(sim.sends[0].content.headers['List-Unsubscribe'], /<https:\/\/qa\.humanismoevolutivo\.com\/api\/qa\/amigos-baja\?/);
  assert.equal(sim.sends[0].content.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
});
