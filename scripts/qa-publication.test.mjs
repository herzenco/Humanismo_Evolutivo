import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const source = {
  'server-only': 'export {}',
  'next/navigation': 'export function unstable_rethrow(error) { if (error === globalThis.qaDynamicSignal) throw error; }',
  '@/data/resources': 'export const resourceArticles = []',
  '@/data/school-calendar-2027': 'export const schoolCourses = []',
  '@/data/school-course-previews': 'export const schoolCoursePreviews = {}',
  '@/data/questions': 'export const questions = []',
  '@/data/questionTitlesEn': 'export const questionTitlesEn = {}',
  '@/data/books': 'export const books = []',
  '@/data/media': 'export const podcastSeries = []',
};
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (Object.hasOwn(source, specifier)) {
      return { url: 'data:text/javascript,' + encodeURIComponent(source[specifier]), shortCircuit: true };
    }
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL('../src/' + specifier.slice(2) + '.ts', import.meta.url).href, context);
    }
    if (specifier === './qa-resource-contract') {
      return nextResolve(new URL('../src/lib/qa-resource-contract.ts', import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});
process.env.QA_RESOURCE_READER_TOKEN = 'a'.repeat(64);
process.env.QA_RESOURCE_SUPABASE_URL = 'https://nywgzeucqbfgvyjfmvgt.supabase.co';
process.env.QA_RESOURCE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mock';
process.env.QA_GATE_ENABLED = 'true';
const { getMagazineArticles } = await import('../src/lib/qa-resources.ts');
const { getEvents } = await import('../src/lib/events.ts');
const { getQaEditorialPages } = await import('../src/lib/editorial-pages.ts');
const { getQaStandaloneVideos } = await import('../src/lib/standalone-videos.ts');
const { applyQaVideoChanges } = await import('../src/lib/qa-video-placement.ts');
hooks.deregister();

function disableQaProject(t) {
  const projectId = process.env.VERCEL_PROJECT_ID;
  delete process.env.VERCEL_PROJECT_ID;
  process.env.QA_GATE_ENABLED = 'false';
  t.after(() => {
    if (projectId !== undefined) process.env.VERCEL_PROJECT_ID = projectId;
    process.env.QA_GATE_ENABLED = 'true';
  });
}

test('Revista picks up an admin publication after an empty response and respects removal', async t => {
  const row = {
    slug: 'articulo-de-prueba', version: 1, updated_at: '2026-11-24T23:58:37.679875+00:00',
    payload: {
      title: 'Artículo de prueba', excerpt: 'Resumen', body: 'Primera línea\n\nSegunda línea',
      publishedAt: '2026-11-24', author: 'Autora', category: 'Revista',
    },
  };
  let entries = [];
  t.mock.method(globalThis, 'fetch', (url, input) => {
    assert.equal(new URL(url).origin, process.env.QA_RESOURCE_SUPABASE_URL);
    assert.equal(input.cache, 'no-store');
    assert.equal(JSON.parse(input.body).p_kind, 'revista');
    return Promise.resolve(Response.json(entries));
  });

  assert.deepEqual(await getMagazineArticles(), []);
  entries = [row];
  const [article] = await getMagazineArticles();
  assert.equal(article.title, row.payload.title);
  assert.equal(article.bodyHtml, '<p>Primera línea</p><p>Segunda línea</p>');
  entries = [{ ...row, version: 2, payload: null }];
  assert.deepEqual(await getMagazineArticles(), []);
});

test('the editorial reader lets Next switch from prerendering to request-time rendering', async t => {
  const signal = new Error('Next.js prerender signal');
  globalThis.qaDynamicSignal = signal;
  t.after(() => { delete globalThis.qaDynamicSignal; });
  t.mock.method(globalThis, 'fetch', async () => { throw signal; });
  await assert.rejects(getMagazineArticles('boletin'), error => error === signal);
});

test('QA publications add event URLs and cannot replace the existing event records', async t => {
  const row = {
    slug: 'evento-de-prueba', version: 2, updated_at: '2026-12-21T20:00:00+00:00',
    payload: {
      title: 'Evento de prueba', titleEn: 'Test event', description: 'Descripción',
      date: '2027-01-07', category: 'Conferencia', location: 'En línea', imageUrl: '/design/event.webp',
    },
  };
  const fetchEvents = t.mock.method(globalThis, 'fetch', (_url, input) => {
    assert.equal(input.cache, 'no-store');
    assert.equal(JSON.parse(input.body).p_kind, 'eventos');
    return Promise.resolve(Response.json([
      row, { ...row, slug: 'smge-2025' }, { ...row, slug: 'retirado', payload: null },
    ]));
  });

  const legacy = ['smge-2025', 'conferencia-paz-2025'];
  assert.deepEqual((await getEvents('es')).map(event => event.id), [row.slug, ...legacy]);
  assert.equal((await getEvents('en'))[0].titleKey, row.payload.titleEn);

  disableQaProject(t);
  assert.deepEqual((await getEvents('es')).map(event => event.id), legacy);
  assert.equal(fetchEvents.mock.callCount(), 2);
});

test('editorial pages pick up only valid QA publications and disappear when withdrawn', async t => {
  const published = {
    slug: 'pagina-de-prueba',
    version: 2,
    updated_at: '2026-12-21T20:00:00+00:00',
    payload: {
      title: 'Página editorial', summary: 'Resumen', body: 'Primera línea\n\nSegunda línea',
      seoTitle: 'Título para compartir', seoDescription: 'Descripción para compartir',
    },
  };
  let entries = [
    published,
    { ...published, slug: 'borrador', payload: null },
    { ...published, slug: 'portada-invalida', payload: { ...published.payload, cover: 'javascript:alert(1)', coverAlt: 'Portada' } },
  ];
  const fetchPages = t.mock.method(globalThis, 'fetch', (_url, input) => {
    assert.equal(JSON.parse(input.body).p_kind, 'paginas');
    assert.equal(input.cache, 'no-store');
    return Promise.resolve(Response.json(entries));
  });

  assert.deepEqual(await getQaEditorialPages(), [{
    ...published.payload, slug: published.slug, updatedAt: published.updated_at,
  }]);
  entries = [];
  assert.deepEqual(await getQaEditorialPages(), []);
  disableQaProject(t);
  entries = [published];
  assert.deepEqual(await getQaEditorialPages(), []);
  assert.equal(fetchPages.mock.callCount(), 2);
});

test('standalone videos respect QA visibility, withdrawal, and reserved numeric URLs', async t => {
  const video = {
    title: 'Video de prueba', titleEn: 'Test video', description: 'Descripción', descriptionEn: '',
    category: 'events', source: 'youtube:HLHjY3NnX2k', duration: '', poster: '/design/test.jpg',
  };
  const row = (slug, payload) => ({ slug, version: 1, updated_at: '2026-12-21T21:00:00+00:00', payload });
  let entries = [
    row('solo-pagina', { ...video, showInLibrary: false, standalonePage: true }),
    row('en-ambos', { ...video, showInLibrary: true, standalonePage: true }),
    row('video-anterior', video),
    row('1', { ...video, showInLibrary: false, standalonePage: true }),
    row('retirado', null),
  ];
  const fetchVideos = t.mock.method(globalThis, 'fetch', (_url, input) => {
    assert.equal(JSON.parse(input.body).p_kind, 'videos');
    assert.equal(input.cache, 'no-store');
    return Promise.resolve(Response.json(entries));
  });
  assert.deepEqual((await getQaStandaloneVideos()).map(entry => entry.slug), ['solo-pagina', 'en-ambos']);
  const library = applyQaVideoChanges([], entries, 'en', true);
  assert.deepEqual(library.map(entry => [entry.id, entry.detailPath]), [
    ['en-ambos', '/video/en-ambos'], ['video-anterior', undefined],
  ]);
  assert.equal(library[0].title, 'Test video');
  assert.deepEqual(applyQaVideoChanges([], entries, 'es', false).map(entry => entry.id), ['video-anterior']);

  entries = [row('en-ambos', { ...video, standalonePage: false, showInLibrary: true })];
  assert.deepEqual(await getQaStandaloneVideos(), []);
  assert.equal(applyQaVideoChanges([], entries, 'es', true)[0].detailPath, undefined);
  disableQaProject(t);
  assert.deepEqual(await getQaStandaloneVideos(), []);
  assert.equal(fetchVideos.mock.callCount(), 2);
});
