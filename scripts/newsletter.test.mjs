import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';

const qa = 'https://qa.humanismoevolutivo.com';
const email1 = 'herzen+heqa-01@herzenco.co';
const email2 = 'herzen+heqa-02@herzenco.co';
const testEnv = {
  NEWSLETTER_ENVIRONMENT: 'qa',
  NEWSLETTER_SUPABASE_URL: 'https://nywgzeucqbfgvyjfmvgt.supabase.co',
  NEWSLETTER_SUPABASE_SECRET_KEY: 'sb_secret_mock',
  NEWSLETTER_FROM_EMAIL: 'newsletter@example.invalid',
  RESEND_API_KEY: 'mock',
  RESEND_NEWSLETTER_SEGMENT_ID: 'mock-segment',
};
Object.assign(process.env, testEnv);

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'server-only') return { url: 'data:text/javascript,export{}', shortCircuit: true };
    if (specifier === 'next/headers') {
      return { url: 'data:text/javascript,export const headers = async () => new Headers({host:"qa.humanismoevolutivo.com",origin:"https://qa.humanismoevolutivo.com"})', shortCircuit: true };
    }
    if (specifier.startsWith('@/')) {
      return next(new URL('../src/' + specifier.slice(2) + '.ts', import.meta.url).href, context);
    }
    return next(specifier, context);
  },
});

const { hashToken, newToken, newsletterConfig, newsletterOrigin, signupSchema } = await import('../src/lib/newsletter.ts');
const { POST } = await import('../src/app/api/boletin/route.ts');
const { confirmNewsletter, unsubscribeNewsletter } = await import('../src/app/boletin/actions.ts');

function signup(body, origin = qa) {
  return POST(new Request(qa + '/api/boletin', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }));
}

function tokenForm(token) {
  const form = new FormData();
  form.set('token', token);
  return form;
}

test('application code does not pin a Supabase project ref', () => {
  const refs = ['iwtcdjkawcjsxmwhzlot', 'qlqkdininewormskpnya', 'nywgzeucqbfgvyjfmvgt'];
  for (const file of [
    'src/lib/newsletter.ts', 'src/lib/qa-resources.ts', 'src/lib/supabase/config.ts',
    'src/data/media.ts', 'next.config.ts', 'src/app/api/book-downloads/route.ts',
  ]) {
    const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    for (const ref of refs) assert.equal(source.includes(ref), false, `${file} still pins ${ref}`);
  }
});

test('environment flags accept the configured project and reject an incomplete client', () => {
  const qaProject = 'https://nywgzeucqbfgvyjfmvgt.supabase.co';
  const marketingProject = 'https://iwtcdjkawcjsxmwhzlot.supabase.co';
  const websiteProject = 'https://qlqkdininewormskpnya.supabase.co';
  assert.equal(newsletterConfig({}), null);
  assert.equal(newsletterConfig({ ...testEnv, NEWSLETTER_ENVIRONMENT: 'staging' }), null);
  assert.equal(newsletterConfig({ ...testEnv, NEWSLETTER_SUPABASE_URL: 'http://example.test' }), null);
  assert.equal(newsletterConfig({ ...testEnv, NEWSLETTER_SUPABASE_SECRET_KEY: 'sb_publishable_mock' }), null);
  assert.equal(newsletterConfig({ ...testEnv, NEWSLETTER_SUPABASE_SECRET_KEY: undefined }), null);
  assert.deepEqual(newsletterConfig(testEnv), { url: qaProject, key: testEnv.NEWSLETTER_SUPABASE_SECRET_KEY });
  assert.equal(newsletterConfig({ ...testEnv, NEWSLETTER_SUPABASE_URL: marketingProject })?.url, marketingProject);
  assert.equal(newsletterConfig({ ...testEnv, NEWSLETTER_ENVIRONMENT: 'production', NEWSLETTER_SUPABASE_URL: websiteProject })?.url, websiteProject);
});

test('request origin, consent, plus-tagged addresses and SHA-256', () => {
  assert.equal(newsletterOrigin(new Request('https://preview.example.invalid', { headers: { origin: 'https://preview.example.invalid' } })), null);
  assert.equal(newsletterOrigin(new Request(qa, { headers: { origin: qa } })), qa);
  const local = 'http://localhost:3000/api/boletin';
  assert.equal(newsletterOrigin(new Request(local, { headers: { host: 'qa.humanismoevolutivo.com', origin: qa } })), qa);
  assert.equal(newsletterOrigin(new Request(local, { headers: { host: 'other.example.test', origin: qa } })), null);
  assert.equal(signupSchema.safeParse({ email: email1, secondaryConsent: false }).success, true);
  assert.equal(signupSchema.safeParse({ email: email1, consent: true }).success, true);
  assert.equal(signupSchema.safeParse({ email: email1, secondaryConsent: true, question: 34, name: 'Test' }).success, false);
  assert.equal(signupSchema.safeParse({ email: email1, secondaryConsent: true, question: 35 }).success, false);
  assert.equal(signupSchema.safeParse({ email: email1, secondaryConsent: true, question: 51, name: 'Test' }).success, true);
  const validate = email => signupSchema.parse({ email, secondaryConsent: true }).email;
  assert.equal(validate(email1.toUpperCase()), email1);
  assert.equal(validate(email2), email2);
  const token = newToken();
  assert.equal(Buffer.from(token, 'base64url').length, 32);
  assert.match(hashToken(token), /^[a-f0-9]{64}$/);
  assert.equal(hashToken('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('SQL protects rows, keeps plus tags, and limits and consumes tokens atomically', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261120150000_newsletter_double_opt_in.sql', import.meta.url), 'utf8');
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public.newsletter_subscriptions from public, anon, authenticated/);
  assert.match(sql, /unique index if not exists newsletter_email_ci .* \(lower\(email\)\)/);
  assert.match(sql, /interval '48 hours'/);
  assert.match(sql, /where status = 'pending' and confirm_token_hash = p_token_hash and confirm_token_expires_at > now\(\)/);
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /interval '10 minutes'\) >= 5/);
  assert.match(sql, /interval '1 day'\) >= 5/);
});

test('mocked intake retries failed delivery and supports confirmation and unsubscribe', async t => {
  const rows = new Map();
  const requests = [];
  const now = Date.now();
  let failDelivery = true;
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url ?? input);
    const args = JSON.parse(init?.body ?? '{}');
    requests.push({ url, args });
    if (url.hostname === 'api.resend.com') {
      if (url.pathname === '/emails' && !failDelivery) return Response.json({ id: 'mock-email' });
      return new Response(null, { status: 503 });
    }
    assert.equal(new Headers(init?.headers).get('apikey'), testEnv.NEWSLETTER_SUPABASE_SECRET_KEY);
    assert.equal(url.origin, testEnv.NEWSLETTER_SUPABASE_URL);
    switch (url.pathname.split('/').at(-1)) {
      case 'signup_newsletter_from_source': {
        if (rows.get(args.p_email)?.sent) return Response.json('skip');
        rows.set(args.p_email, {
          email: args.p_email, hash: args.p_confirm_hash, bajaHash: args.p_unsubscribe_hash,
          expires: now + 1000, status: 'pending', resend_synced_at: null,
        });
        return Response.json('send');
      }
      case 'finish_newsletter_confirmation_delivery': {
        const row = [...rows.values()].find(item => item.hash === args.p_confirm_hash);
        assert.ok(row);
        row.sent = args.p_sent;
        return new Response(null, { status: 204 });
      }
      case 'confirm_newsletter': {
        const row = [...rows.values()].find(item => item.hash === args.p_token_hash && item.expires > now && item.status === 'pending');
        if (!row) return Response.json(null);
        row.status = 'confirmed';
        return Response.json({ email: row.email });
      }
      case 'unsubscribe_newsletter': {
        const row = [...rows.values()].find(item => item.bajaHash === args.p_token_hash);
        if (!row) return Response.json(null);
        row.status = 'unsubscribed';
        return Response.json({ email: row.email });
      }
      default: assert.fail('Unexpected RPC');
    }
  });

  assert.equal((await signup({ website: 'bot' }, 'https://preview.example.invalid')).status, 403);
  assert.deepEqual(await (await signup({ website: 'bot' })).json(), { ok: true });
  assert.equal(requests.length, 0);
  for (const body of [{ email: email1 }, { email: email1, secondaryConsent: false }, { email: email1, consent: true }]) {
    const declined = await signup(body);
    assert.equal(declined.status, 200);
    assert.deepEqual(await declined.json(), { ok: true, secondaryConsent: false });
  }
  assert.equal((await signup({ email: email1, secondaryConsent: 'yes' })).status, 400);
  assert.equal(requests.length, 0);
  assert.equal((await signup({ email: email1, secondaryConsent: true })).status, 503);
  assert.equal(rows.get(email1).sent, false);
  failDelivery = false;
  assert.deepEqual(await (await signup({ email: email1, secondaryConsent: true })).json(), { ok: true });
  assert.deepEqual(await (await signup({ email: email1, secondaryConsent: true })).json(), { ok: true });
  assert.deepEqual(await (await signup({ email: email2, secondaryConsent: true, name: 'Test', question: 35 })).json(), { ok: true });
  assert.ok(requests.some(request => request.args.p_email === email2 && request.args.p_source === 'pregunta-35' && request.args.p_secondary_consent === true && request.args.p_consent === true));
  assert.ok(requests.some(request => request.args.p_email === email1 && request.args.p_source === 'boletin'));
  assert.ok(requests.some(request => request.args.to?.includes(email2) && request.args.text.includes('pregunta 35')));

  const outbound = requests.filter(request => request.url.pathname === '/emails').slice(1);
  assert.equal(outbound.length, 2);
  assert.equal(rows.size, 2);
  assert.equal(rows.get(email1).status, 'pending');
  const links = email => Array.from(outbound.find(request => request.args.to[0] === email).args.text.matchAll(/https:\/\/[^ .]+(?:\.[^ .]+)*\/boletin\/\w+\?token=([\w-]+)/g), match => match[1]);
  const [token1, baja1] = links(email1);
  const [token2] = links(email2);
  assert.equal(rows.get(email1).hash, hashToken(token1));
  rows.get(email2).expires = now - 1;
  assert.equal(await confirmNewsletter(null, tokenForm(token2)), false, 'expired token');
  assert.equal(await confirmNewsletter(null, tokenForm(token1)), true);
  assert.equal(await confirmNewsletter(null, tokenForm(token1)), false, 'reused token');
  assert.equal(rows.get(email1).status, 'confirmed');
  assert.equal(rows.get(email1).resend_synced_at, null);
  assert.equal(await unsubscribeNewsletter(null, tokenForm(baja1)), true);
  assert.equal(rows.get(email1).status, 'unsubscribed');
});
