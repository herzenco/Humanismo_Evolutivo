import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/server') {
      return { url: 'data:text/javascript,export const after = callback => globalThis.bookMailEffects?.push(callback)', shortCircuit: true };
    }
    if (specifier === '@/lib/qa-book-mail') {
      return { url: 'data:text/javascript,export const queueQaBookMail = (...args) => globalThis.queuedBookMail?.push(args)', shortCircuit: true };
    }
    if (specifier === '@/lib/qa-book-mail-policy') {
      return nextResolve('../src/lib/qa-book-mail-policy.ts', { ...context, parentURL: import.meta.url });
    }
    if (specifier === '@/lib/newsletter') {
      return nextResolve('../src/lib/newsletter.ts', { ...context, parentURL: import.meta.url });
    }
    if (specifier === '@/lib/secondary-consent') {
      return nextResolve('../src/lib/secondary-consent.ts', { ...context, parentURL: import.meta.url });
    }
    if (specifier === '@/lib/qa-resources') {
      return { url: 'data:text/javascript,export const getBooks = async () => [{id:"book",title:"Title from catalog",downloadAvailable:true}]', shortCircuit: true };
    }
    if (specifier === '@/lib/supabase/newsletter') {
      return { url: 'data:text/javascript,export const createNewsletterClient = () => globalThis.createDownloadClient ? globalThis.createDownloadClient() : ({rpc: globalThis.recordDownload})', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { POST } = await import('../src/app/api/book-downloads/route.ts');
hooks.deregister();

const origin = 'https://qa.humanismoevolutivo.com';
function submit(overrides = {}) {
  return POST(new Request(origin + '/api/book-downloads', {
    method: 'POST',
    headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Reader', email: 'Reader@Example.test', bookId: 'book', ...overrides }),
  }));
}

test('download intake returns 503 when registration is not configured or the database rejects it', async () => {
  globalThis.createDownloadClient = () => null;
  try {
    assert.equal((await submit()).status, 503);
  } finally {
    delete globalThis.createDownloadClient;
  }
  globalThis.recordDownload = () => ({ data: null, error: { code: '42501' } });
  try {
    assert.equal((await submit()).status, 503);
  } finally {
    delete globalThis.recordDownload;
  }
});

test('download intake validates email and book, ignores honeypots, and honors the database limit', async () => {
  const calls = [];
  globalThis.recordDownload = (rpc, args) => {
    calls.push({ rpc, args });
    return { data: calls.length === 1, error: null };
  };
  try {
    assert.equal((await submit({ email: 'wrong' })).status, 400);
    assert.equal((await submit({ bookId: 'missing' })).status, 404);
    assert.equal((await submit({ website: 'spam' })).status, 200);
    assert.equal(calls.length, 0);
    assert.equal((await submit({ bookTitle: 'Untrusted title' })).status, 200);
    assert.equal(calls[0].rpc, 'record_book_download_contact');
    assert.equal(calls[0].args.p_email, 'reader@example.test');
  assert.equal(calls[0].args.p_book_title, 'Title from catalog');
  assert.equal(calls[0].args.p_secondary_consent, false);
  assert.equal((await submit()).status, 429);
  assert.equal((await submit({ secondaryConsent: false })).status, 429);
  calls.length = 0;
  globalThis.recordDownload = (rpc, args) => {
    calls.push({ rpc, args });
    return { data: true, error: null };
  };
  assert.equal((await submit({ secondaryConsent: true, email: 'Other@Example.test' })).status, 200);
  assert.equal(calls.at(-1).args.p_secondary_consent, true);
  assert.equal(calls.at(-1).args.p_email, 'other@example.test');
  } finally {
    delete globalThis.recordDownload;
  }
});

test('a successful QA download queues the trusted book title and the explicit consent choice', async () => {
  globalThis.bookMailEffects = [];
  globalThis.queuedBookMail = [];
  globalThis.recordDownload = () => ({ data: true, error: null });
  try {
    assert.equal((await submit({ bookTitle: 'Untrusted title', secondaryConsent: true })).status, 200);
    assert.equal(globalThis.bookMailEffects.length, 1);
    await globalThis.bookMailEffects[0]();
    assert.deepEqual(globalThis.queuedBookMail, [[
      'reader@example.test', { id: 'book', title: 'Title from catalog', downloadAvailable: true }, true,
    ]]);
  } finally {
    delete globalThis.bookMailEffects;
    delete globalThis.queuedBookMail;
    delete globalThis.recordDownload;
  }
});
