import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { books } from '../src/data/books';
import { isMinorsCourse, schoolCourses, schoolYearSessions } from '../src/data/school-calendar-2027';
import { schoolCoursePreviews } from '../src/data/school-course-previews';
import { publishedQuestions, questionPath } from '../src/data/questions';
import { videoLibrary } from '../src/data/video-library';
import { questionPlayback } from '../src/config/youtube';
import { homeVideos } from '../src/config/home-videos';
import { getBookDownload } from '../src/lib/book-downloads';
import { indexablePaths } from '../src/lib/indexable-paths';
import { EN_ENABLED, PORTAL_ENABLED } from '../src/lib/release-flags';
import { EDUCATION_WAITLIST_URL, SITE_URL, absoluteUrl, localizedPath } from '../src/lib/site';

test('every book has an existing valid PDF for both languages', () => {
  for (const book of books) for (const language of ['es', 'en'] as const) {
    const download = getBookDownload(book.id, language);
    expect(readFileSync(`public/books/${download.file}`).subarray(0, 5).toString()).toBe('%PDF-');
  }
  expect(getBookDownload('lo-mejor-esta-por-venir', 'en').language).toBe('es');
  expect(localizedPath('/en/libros?q=book#download', 'es')).toBe('/libros?q=book#download');
});

test('every indexable URL serves unique metadata, correct canonicals and language alternates', async ({ request }) => {
  const canonicals = new Set<string>();
  const languages = EN_ENABLED ? ['es', 'en'] as const : ['es'] as const;
  for (const language of languages) for (const path of indexablePaths()) {
    const response = await request.get(localizedPath(path, language));
    expect(response.status(), `${language}:${path}`).toBe(200);
    const html = await response.text();
    expect(html).toContain(`<html lang="${language}"`);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect(canonical, `${language}:${path}`).toBe(absoluteUrl(path, language));
    expect(canonicals.has(canonical!)).toBe(false); canonicals.add(canonical!);
    expect(html).toContain('hrefLang="es"');
    if (EN_ENABLED) expect(html).toContain('hrefLang="en"');
    else expect(html).not.toContain('hrefLang="en"');
    expect(html).toMatch(/<meta name="description" content="[^"]{20,}"/);
    expect(html).toMatch(/<meta property="og:image" content="https?:/);
    const ogUrl = html.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
    expect(ogUrl).toBe(canonical);
    for (const json of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) expect(() => JSON.parse(json[1])).not.toThrow();
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  if (EN_ENABLED) expect((sitemap.match(/<loc>/g) || []).length).toBe(canonicals.size);
  else {
    expect(sitemap).not.toMatch(/humanismoevolutivo\.com\/en(?:\/|<|")/);
    expect(sitemap).not.toContain('/portal');
    expect(sitemap).not.toContain('/auth');
    for (const canonical of canonicals) expect(sitemap).toContain(`<loc>${canonical}</loc>`);
  }
  expect(sitemap).not.toContain('yosoynosotros.');
  expect(sitemap).not.toContain('biografia-mcm');
  expect(sitemap).not.toContain('/chatbot');
  expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
});

test('missing resources return HTTP 404 and utility pages are not indexable', async ({ request }) => {
  const missing = ['/chatbot', '/libros/6', '/libros/06', '/libros/missing', '/libros/biografia-mcm', '/eventos/missing', '/medios/show/missing', '/medios/missing/missing', '/video/1junk', '/missing'];
  if (EN_ENABLED) missing.push('/en/libros/missing');
  for (const path of missing) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  if (!EN_ENABLED) {
    const home = await request.get('/en', { maxRedirects: 0 });
    expect(home.status()).toBe(308);
    expect(new URL(home.headers().location, 'http://127.0.0.1').pathname).toBe('/');
    const book = await request.get('/en/libros/x', { maxRedirects: 0 });
    expect(book.status()).toBe(308);
    expect(new URL(book.headers().location, 'http://127.0.0.1').pathname).toBe('/libros/x');
  }
  const utility = EN_ENABLED ? ['/auth', '/buscar?q=test', '/en/auth', '/en/buscar?q=test'] : ['/buscar?q=test'];
  for (const path of utility) {
    expect(await (await request.get(path)).text()).toMatch(/name="robots" content="noindex/);
  }
  if (!PORTAL_ENABLED) {
    for (const path of ['/portal', '/portal/cursos/x', '/auth', '/auth/callback']) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(404);
      expect(response.headers()['x-robots-tag']).toBe('noindex');
    }
  }
  const admin = await request.get('/admin', { maxRedirects: 0 });
  expect(admin.status()).toBe(308); expect(new URL(admin.headers().location).origin).toBe('https://admin.humanismoevolutivo.com');
  const es = await request.get('/es/libros?source=test', { maxRedirects: 0 });
  expect(es.status()).toBe(308); expect(es.headers().location).toContain('/libros?source=test');
});

test('public pages keep browser safeguards and link out to education', async ({ page, request }) => {
  for (const path of ['/', '/libros/yo-soy-nosotros', '/contacto']) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    const headers = response.headers();
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toContain('camera=()');
  }

  await page.goto('/');
  const desktopPortal = page.locator('header').getByRole('link', { name: 'Portal educativo' });
  await expect(desktopPortal).toBeVisible();
  await expect(desktopPortal).toHaveAttribute('href', EDUCATION_WAITLIST_URL);
  await expect(page.locator('footer').getByRole('link', { name: 'Portal educativo' })).toHaveAttribute('href', EDUCATION_WAITLIST_URL);
  await expect(page.locator('footer').getByRole('link', { name: 'Únete a la comunidad' })).toHaveAttribute('href', EDUCATION_WAITLIST_URL);
  await expect(page.getByRole('link', { name: /Únete al Club de Amigos que Evolucionan/i })).toHaveAttribute('href', '#s8');
  await expect(page.locator('#s8').getByRole('link', { name: 'Únete al club' })).toHaveAttribute('href', EDUCATION_WAITLIST_URL);
  await expect(page.locator('#s8').getByRole('link', { name: 'Acceso anticipado' })).toHaveAttribute('href', EDUCATION_WAITLIST_URL);
  await expect(page.locator('#portal').getByRole('link', { name: 'Acceso anticipado' })).toHaveAttribute('href', EDUCATION_WAITLIST_URL);

  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole('button', { name: 'Abrir menú' });
  await menu.click();
  const mobilePortal = page.locator('#site-mobile-nav').getByRole('link', { name: 'Portal educativo' });
  await expect(mobilePortal).toBeVisible();
  await expect(mobilePortal).toHaveAttribute('href', EDUCATION_WAITLIST_URL);
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
});

test('built public pages have no Education portal, auth or signup links', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => new URL(url).pathname);
  expect(paths).toContain('/');
  for (const path of [...new Set([...paths, '/buscar'])]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    const html = await response.text();
    for (const [, href] of html.matchAll(/<a\b[^>]*?\bhref="([^"]*)"/gi)) {
      const url = new URL(href.replaceAll('&amp;', '&'), SITE_URL);
      if (!url.hostname.split('.').some((label) => label === 'educacion' || label.startsWith('educacion-'))) continue;
      expect(url.pathname, `${path}: ${href}`).not.toMatch(/^\/(portal|auth)(?:\/|$)/i);
      expect(url.searchParams.getAll('mode'), `${path}: ${href}`).not.toContain('signup');
    }
  }
});

test('contact form is enabled without Turnstile', async ({ page }) => {
  await page.goto('/contacto');
  await expect(page.locator('a[href="tel:+529984043755"]')).toHaveText('+52 998 404 3755');
  await expect(page.locator('a[href="https://wa.me/529984043755"]')).toBeVisible();
  await expect(page.locator('select[name="category"] option')).toHaveText([
    'Sin categoría', 'Cursos', 'Visitas', 'Prensa', 'Información institucional',
  ]);
  await expect(page.locator('.cf-turnstile, script[src*="turnstile"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Enviar mensaje' })).toBeEnabled();
});

test('garden visit and course details use confirmed information', async ({ page }) => {
  await page.goto('/jardines');
  const visit = page.getByRole('region', { name: 'Visita', exact: true });
  await expect(visit).toContainText('Entrada gratuita');
  await expect(visit).not.toContainText('Horario:');
  await expect(visit.getByRole('link', { name: /lista de espera/ })).toHaveAttribute('href', EDUCATION_WAITLIST_URL);
  await page.goto('/');
  await expect(page.locator('#portal')).toContainText('Cursos gratuitos');
  await expect(page.locator('#portal')).toContainText('Ubicación: Jardín de la Filosofía, Parque Cancún');
  await expect(page.locator('#portal a[href="/clases"]')).toHaveText('Cursos de Filosofía y Antropología en Cancún');
});

// The load event can precede React hydration. Advance the clock only after
// the overlay has checked the actual storage key on this document.
async function installWelcomeClock(page: Page) {
  await page.clock.install();
  await page.addInitScript((key) => {
    const getItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function (name) {
      const value = getItem.call(this, name);
      if (name === key && this === localStorage) document.documentElement.dataset.welcomeChecked = 'true';
      return value;
    };
  }, `welcomeVideoSeen:${homeVideos.philosophers.id}`);
}

async function advanceWelcomeClock(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-welcome-checked', 'true');
  await page.clock.fastForward(5100);
}

test('first visit opens the welcome video, and Escape restores focus before the next visit', async ({ page }) => {
  await installWelcomeClock(page);
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: /saltar/i });
  await expect(skipLink).toBeFocused();

  const dialog = page.getByRole('dialog', { name: 'Conoce a los tres filósofos' });
  await expect(dialog).toHaveCount(0);
  await advanceWelcomeClock(page);
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole('button', { name: 'Cerrar' });
  await expect(close).toBeVisible();
  await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  if (homeVideos.philosophers.youtubeId) {
    await expect(dialog.getByText('Cargar reproductor de YouTube')).toBeVisible();
  } else {
    const video = dialog.locator('video');
    await expect(video).toHaveAttribute('src', '/api/qa-media/philosophers');
    await expect(video).toHaveJSProperty('autoplay', false);
    await expect(video).toHaveJSProperty('paused', true);
    await expect(video).toHaveJSProperty('controls', true);
  }
  await expect.poll(() => page.evaluate(
    (id) => localStorage.getItem(`welcomeVideoSeen:${id}`),
    homeVideos.philosophers.id,
  )).toBe('true');

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(skipLink).toBeFocused();
  await page.reload();
  await advanceWelcomeClock(page);
  await expect(dialog).toHaveCount(0);
});

test('mobile welcome ends automatically and can be replayed from Sobre el autor', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 680 });
  await installWelcomeClock(page);
  await page.goto('/autor');
  const dialog = page.getByRole('dialog', { name: 'Conoce a los tres filósofos' });
  await advanceWelcomeClock(page);
  await expect(dialog).toBeVisible();
  if (homeVideos.philosophers.youtubeId) {
    await page.route('https://www.youtube.com/iframe_api', route => route.fulfill({
      contentType: 'application/javascript',
      body: 'window.YT = { ready: f => f(), Player: function(frame, options) { frame.addEventListener("finish", () => options.events.onStateChange({data: 0})); frame.dataset.ready = "true"; } }',
    }));
    await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ body: '' }));
    await dialog.getByText('Cargar reproductor de YouTube').click();
    const frame = dialog.locator('iframe[data-ready="true"]');
    await expect(frame).toHaveAttribute('src', new RegExp('/embed/' + homeVideos.philosophers.youtubeId));
    await frame.dispatchEvent('finish');
  } else {
    await dialog.locator('video').dispatchEvent('ended');
  }
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Volver a ver a los tres filósofos' }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialog).toHaveCount(0);
  await page.goto('/');
  await advanceWelcomeClock(page);
  await expect(dialog).toHaveCount(0);
});

test('home controls retain names from their visible content', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('header .site-brand')).toHaveAccessibleName('Humanismo Evolutivo Transpersonal');
  await expect(page.locator('header .site-brand-logo')).toHaveAccessibleName('Humanismo Evolutivo Transpersonal');
  const philosophersLink = page.getByRole('link', { name: /Conoce a los tres filósofos/i });
  await expect(philosophersLink).toHaveAttribute('href', '#s1');
  await philosophersLink.click();
  await expect(page).toHaveURL(/#s1$/);
  const player = page.getByRole('dialog', { name: 'Introducción al Humanismo Evolutivo' });
  await expect(player).toBeVisible();
  await expect.poll(() => page.locator('#s1 h2').evaluate(heading => {
    const { top, bottom } = heading.getBoundingClientRect();
    const headerBottom = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
    return top >= headerBottom && bottom <= window.innerHeight;
  })).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Ver el video de los tres filósofos' })).toBeVisible();
  await expect(page.locator('button.he-abf7b48b8')).toHaveAccessibleName(/documental.*Parque Cancún/i);
  await expect(page.locator('img.he-documentary-poster')).toHaveAccessibleName('Parque Cancún');
  await expect(page.locator('a[href*="biografia-mcm"]')).toHaveCount(0);
  const bookNumbers = ['01', '02', '03', '04', '05', '06', '07', '08', '09'];
  await expect(page.locator('#s6 .he-59f40951f')).toHaveText(bookNumbers);
  await page.goto('/libros');
  await expect(page.getByText('Biografía MCM', { exact: true })).toHaveCount(0);
  await expect(page.locator('a[href*="biografia-mcm"]')).toHaveCount(0);
  await expect(page.locator('.design-book-row')).toHaveCount(9);
  await expect(page.locator('.design-book-row .design-eyebrow')).toHaveText(
    bookNumbers.map(number => new RegExp(`^${number} ·`)),
  );
});

test('homepage cards fit phone and tablet widths without colliding with their arrows', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem(`welcomeVideoSeen:${homeVideos.philosophers.id}`, 'true'));
  for (const width of [320, 639, 640, 768, 925, 1024, 1100]) {
    await page.setViewportSize({ width, height: 925 });
    await page.goto('/');
    const links = page.locator('#contenidos a');
    await expect(links).toHaveCount(8);
    const metrics = await links.evaluateAll(items => {
      const cardsFit = items.every(item => {
        const box = item.getBoundingClientRect();
        const label = item.querySelector('.home-content-label')!;
        const arrow = item.querySelector('.home-content-arrow')!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(label);
        return [...range.getClientRects()].every(line => line.left >= box.left && line.right <= arrow.left + 1);
      });
      return { cardsFit, sharedRow: items[0].getBoundingClientRect().top === items[1].getBoundingClientRect().top };
    });
    expect(metrics, `Homepage at ${width}px`).toEqual({ cardsFit: true, sharedRow: width >= 640 });
    if (width === 925) {
      const heading = await page.locator('#hub-title').boundingBox();
      const cards = await page.locator('#contenidos').boundingBox();
      expect(heading!.y + heading!.height).toBeLessThan(cards!.y);
      expect(cards!.width).toBeGreaterThan(800);
    }
  }
});

test('public page templates fit narrow phones and tablets, including the open mobile menu', async ({ page }) => {
  test.setTimeout(90000);
  const routes = ['/', '/autor', '/vision', '/jardines', '/eventos', '/eventos/smge-2025', '/contacto', '/libros', '/libros/yo-soy-nosotros', '/clases', '/clases/introduccion-a-la-filosofia', '/videos', '/podcasts', '/medios/yo-soy-nosotros/introduccion-yo-soy-nosotros', '/resources', '/boletin', '/51preguntas', '/51preguntas/pregunta_51', '/buscar?q=filosofia', '/privacidad'];
  for (const width of [320, 390, 768, 925, 1024]) {
    await page.setViewportSize({ width, height: 725 });
    for (const route of routes) {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.ok(), route).toBe(true);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(1);
      const clipped = await page.locator('main h1, main h2, main h3').evaluateAll(headings => headings
        .filter(heading => heading.clientWidth > 1 && heading.scrollWidth > heading.clientWidth + 3)
        .map(heading => heading.textContent));
      expect(clipped, `Clipped headings on ${route} at ${width}px`).toEqual([]);
    }
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/libros');
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  const mobile = page.getByRole('navigation', { name: 'Menú principal' });
  await expect(mobile.getByRole('link', { name: 'Buscar' })).toHaveAttribute('href', '/buscar');
  await mobile.getByText('Recursos').click();
  await expect(mobile.getByRole('link', { name: 'Preguntas' })).toBeVisible();
  await page.keyboard.press('Escape');
  // The first Escape closes the disclosure and the second closes the menu.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeFocused();
});

test('Clases is active in the main navigation and Recursos closes independently', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/clases');
  const desktop = page.getByRole('navigation', { name: 'Principal', exact: true });
  await expect(desktop.locator(':scope > a[href="/clases"]')).toHaveAttribute('aria-current', 'page');
  await expect(desktop.locator('details a[href="/clases"]')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  const mobile = page.getByRole('navigation', { name: 'Menú principal' });
  await expect(mobile.locator(':scope > a[href="/clases"]')).toHaveAttribute('aria-current', 'page');
  const resources = mobile.locator('summary');
  await resources.focus();
  await page.keyboard.press('Enter');
  await expect(mobile.getByRole('link', { name: 'Preguntas' })).toBeVisible();
  await expect(mobile.locator('details a[href="/clases"]')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(mobile.getByRole('link', { name: 'Libros', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(resources).toBeFocused();
  await expect(mobile.getByRole('link', { name: 'Preguntas' })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir menú' })).toBeFocused();
});

test('video and download dialogs stay inside a short landscape viewport', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.addInitScript(() => localStorage.setItem(`welcomeVideoSeen:${homeVideos.philosophers.id}`, 'true'));
  for (const [route, trigger] of [
    ['/', 'Ver el video de los tres filósofos'],
    ['/libros', 'Descargar libro (PDF)'],
  ]) {
    await page.goto(route);
    await page.getByRole('button', { name: trigger, exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect.poll(() => dialog.evaluate(node => {
      const { top, right, bottom, left } = node.getBoundingClientRect();
      return top >= 0 && right <= innerWidth + 1 && bottom <= innerHeight + 1 && left >= 0;
    })).toBe(true);
    await expect(dialog.getByRole('button', { name: 'Cerrar' })).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
});

test('old language preferences do not break hydration and language navigation preserves the page', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.goto('/libros?source=test#library');
  await expect(page.locator('html')).toHaveAttribute('lang','es');
  if (!EN_ENABLED) {
    await expect(page.locator('.site-language-toggle')).toHaveCount(0);
    await expect(page.locator('a[href="/portal"], a[href^="/auth"]')).toHaveCount(0);
    expect(errors).toEqual([]);
    return;
  }
  await page.getByRole('button', { name: 'Toggle language' }).first().click();
  await page.getByRole('menuitem', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/libros\?source=test#library/);
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('header a[href="/en/autor"]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

for (const [path, bookId, filenamePart] of [
  ['/libros', 'lo-mejor-esta-por-venir', 'venir'],
  ['/libros/lo-mejor-esta-por-venir', 'lo-mejor-esta-por-venir', 'venir'],
  ['/libros/introduccion-al-humanismo-evolutivo-transpersonal', 'introduccion-al-humanismo-evolutivo-transpersonal', 'Introducción al Humanismo Evolutivo Transpersonal.pdf'],
  ['/libros/introduccion-a-la-filosofia-de-occidente', 'introduccion-a-la-filosofia-de-occidente', 'Introducción a la Filosofía de Occidente.pdf'],
  ['/libros/introduccion-a-la-antropologia', 'introduccion-a-la-antropologia', 'Introducción a la Antropología.pdf'],
]) {
  test(`${path} downloads the book and omits personal data from analytics`, async ({ page }) => {
    const leads: unknown[] = [];
    await page.route('**/api/book-downloads', route => {
      leads.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true } });
    });
    await page.goto(path);
    if (path === '/libros') {
      const bookLink = page.locator(`a[href="/libros/${bookId}"]`).filter({ hasText: /Explor/ }).first();
      await bookLink.locator('..').getByRole('button').click();
    } else {
      await page.getByRole('button', { name: 'Descargar Libro', exact: true }).click();
    }
    const dialog = page.getByRole('dialog');
    await dialog.locator('input[type="text"]').fill('Test Reader');
    await dialog.locator('input[type="email"]').fill('reader@example.test');
    if (path !== '/libros') await page.evaluate(() => { Reflect.deleteProperty(window, 'dataLayer'); });
    const downloadPromise = page.waitForEvent('download');
    await dialog.locator('button[type="submit"]').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain(filenamePart);
    expect(leads).toEqual([{
      name: 'Test Reader', email: 'reader@example.test', bookId, website: '',
    }]);
    const analytics = await page.evaluate(() => JSON.stringify(window.dataLayer ?? []));
    if (path !== '/libros') expect(analytics).toContain('book_download_form_submit');
    expect(analytics).not.toContain('reader@example.test');
    expect(analytics).not.toContain('Test Reader');
  });
}

const courseCredit = 'Curso basado en la obra de Luis B. Gómez y de Marcos Constandse.';
const catalogBlurbs = [
  'Una visión transpersonal del mundo: de la pregunta por el ser al desarrollo de la consciencia.',
  'Explora la relación entre la conciencia, la naturaleza y nuestra responsabilidad con la vida.',
  'Un recorrido por la evolución, el imperativo ético y el trabajo consciente al servicio del bien común.',
  'El trabajo, la ética y la empresa como caminos de autorrealización y transformación social.',
];

test('2027 clases pages show sheet descriptions, teachers, plans and the Saturday overlap', async ({ page, request }) => {
  test.setTimeout(60_000);
  const redirect = await request.get('/en/clases', { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(new URL(redirect.headers().location, 'http://127.0.0.1').pathname).toBe('/clases');

  await page.goto('/clases');
  const titles = await page.locator('section[aria-labelledby="cursos-title"] h3').allTextContents();
  expect(titles).toEqual(schoolCourses.map(course => course.title));
  const listing = await page.content();
  await expect(page.locator('h1')).toHaveText('Cursos de Filosofía y Antropología en Cancún');
  expect(listing).not.toContain('Docente por confirmar');
  expect(listing).not.toContain('45 lecciones');
  expect(listing).not.toContain('11 lecciones');
  expect(listing).not.toContain(courseCredit);
  expect(listing).not.toMatch(/drive\.google|docs\.google/i);
  for (const blurb of catalogBlurbs) expect(listing).not.toContain(blurb);

  for (const course of schoolCourses) {
    const card = page.locator(`#curso-${course.id}`);
    await expect(card).toContainText('Ubicación: Jardín de la Filosofía, Parque Cancún');
    if (course.termSessions) {
      await expect(card).toContainText(schoolCoursePreviews[course.id].es.summary);
      await expect(card).toContainText(`${schoolYearSessions(course.termSessions)} sesiones`);
    } else await expect(card).not.toContainText('sesiones');
    if (course.instructor) await expect(card).toContainText(`Docente: ${course.instructor}`);
    else await expect(card).not.toContainText('Docente:');
  }

  const saturday = page.locator('section[aria-labelledby="horario-dia-6"]');
  for (const title of ['Historia de las Religiones', 'Filosofía para niños']) {
    const item = saturday.locator('li').filter({ hasText: title });
    await expect(item).toContainText('10:00');
    await expect(item).toContainText('11:00');
  }
  await expect(saturday.locator('li').filter({ hasText: 'El arte de ser empresario' })).toContainText('11:00');

  for (const course of schoolCourses) {
    await page.goto(`/clases/${course.id}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(course.title);
    const hero = page.locator('main section').first();
    await expect(hero).toContainText('Cursos gratuitos');
    await expect(hero).toContainText('Ubicación: Jardín de la Filosofía, Parque Cancún');
    if (course.instructor) await expect(hero).toContainText(`Docente: ${course.instructor}`);
    else await expect(hero).not.toContainText('Docente:');
    if (schoolCoursePreviews[course.id]?.es.credit) await expect(page.getByText(courseCredit, { exact: true })).toBeVisible();
    else await expect(page.getByText(courseCredit)).toHaveCount(0);
    const signup = page.getByRole('link', { name: 'Inscribirme' });
    if (isMinorsCourse(course.id)) {
      await expect(signup).toHaveCount(0);
      await expect(hero).toContainText('autorización por escrito');
    } else await expect(signup).toHaveAttribute('href', EDUCATION_WAITLIST_URL);
    if (!course.days) {
      await expect(page.locator('main time')).toHaveCount(0);
      await expect(page.locator('#course-sample')).toHaveCount(0);
      continue;
    }
    if (course.classPlanPending) {
      await expect(page.getByRole('heading', { name: 'Plan de clases', exact: true })).toHaveCount(0);
    } else {
      const lessonPlan = page.getByRole('region', { name: 'Plan de clases', exact: true });
      await expect(lessonPlan.getByRole('listitem')).toHaveCount(5);
      const cardTops = await lessonPlan.getByRole('listitem').evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
      expect(new Set(cardTops).size).toBe(1);
      await expect(lessonPlan.getByRole('link', { name: 'Únete a Amigos que evolucionan para aprender más' })).toHaveAttribute('href', '/#s8');
    }
    const html = await page.content();
    expect(html).not.toMatch(/drive\.google|docs\.google/i);
    await expect(page.locator('time').first()).toHaveText(course.start);
  }
});

test('failed download registration never reports success or triggers a file', async ({ page }) => {
  await page.route('**/api/book-downloads', route => route.fulfill({ status: 503, json: { ok: false } }));
  let downloads = 0; page.on('download', () => downloads++);
  await page.goto('/libros/lo-mejor-esta-por-venir');
  await page.getByRole('button', { name: 'Descargar Libro', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('input[type="text"]').fill('Test Reader'); await dialog.locator('input[type="email"]').fill('reader@example.test');
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog.getByRole('alert')).toHaveText('No se pudo descargar el libro. Inténtalo de nuevo.');
  await expect(dialog.locator('form')).toBeVisible();
  await expect(dialog.locator('input[type="email"]')).toHaveValue('reader@example.test');
  await expect(dialog.locator('button[type="submit"]')).toBeEnabled();
  expect(downloads).toBe(0);
});

test('a failed catalog download shows a Spanish error and keeps the form open', async ({ page }) => {
  await page.route('**/api/book-downloads', route => route.fulfill({ status: 503, json: { ok: false } }));
  await page.goto('/libros?descargar=dejalo-ser');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Nombre completo' }).fill('Test Reader');
  await dialog.getByRole('textbox', { name: 'Correo electrónico' }).fill('reader@example.test');
  await dialog.getByRole('button', { name: 'Descargar Libro', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('No se pudo descargar el libro. Inténtalo de nuevo.');
  await expect(dialog.getByRole('textbox', { name: 'Nombre completo' })).toHaveValue('Test Reader');
  await expect(dialog.getByRole('textbox', { name: 'Correo electrónico' })).toHaveValue('reader@example.test');
  await expect(dialog.getByRole('button', { name: 'Descargar Libro', exact: true })).toBeEnabled();
});



test('Vision tabs switch between the essay and the personal creed', async ({ page }) => {
  await page.goto('/vision');
  await expect(page.getByRole('tab', { name: 'Visión' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Credo personal' }).click();
  await expect(page.getByRole('tab', { name: 'Visión' })).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByRole('tab', { name: 'Credo personal' })).toHaveCSS('background-color', 'rgb(250, 247, 239)');
  await expect(page.getByRole('heading', { name: 'Credo personal' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'La fuente de la que bebí:' })).toBeHidden();
  const index = page.getByRole('navigation', { name: 'En este ensayo' });
  await expect(index.getByRole('link')).toHaveCount(4);
  await index.getByRole('link').last().click();
  await expect(page).toHaveURL(/#credo-realizacion$/);
});

test('November newsletter opens a dedicated edition and confirmation routes still resolve', async ({ page, request }) => {
  await page.goto('/boletin');
  await page.getByRole('link', { name: 'Leer edición' }).first().click();
  await expect(page).toHaveURL(/\/boletin\/noviembre-2026$/);
  await expect(page.getByRole('heading', { name: 'Un jardín para mirar de nuevo' })).toBeVisible();
  expect((await request.get('/boletin/confirmar')).ok()).toBe(true);
  expect((await request.get('/boletin/abril-1999')).status()).toBe(404);
});

test('the question collection is separate from the introduction and preserves navigation', async ({ page }) => {
  await page.goto('/51preguntas');
  await page.getByRole('region', { name: 'Introducción', exact: true }).getByText('Ver la colección').click();
  await expect(page).toHaveURL(/#coleccion$/);
  const collection = page.getByRole('region', { name: 'Colección de preguntas' });
  await expect(collection.locator('summary')).toHaveCount(51);
  await page.goto(questionPath(publishedQuestions()[1]));
  const nav = page.getByRole('navigation', { name: 'Navegación entre preguntas' });
  await expect(nav.getByText('Pregunta anterior')).toBeVisible();
  await expect(nav.getByText('Siguiente pregunta')).toBeVisible();
});

test('all question pages render their answer and show a video only when one is published', async ({ request }) => {
  for (const question of publishedQuestions()) {
    const response = await request.get(questionPath(question));
    expect(response.ok(), `Question ${question.number}`).toBe(true);
    const html = await response.text();
    expect(html).toContain('id="question-narration"');
    const mapped = questionPlayback(question.number);
    expect(html.includes('<video'), `Video on question ${question.number}`).toBe(!mapped && Boolean(question.videos?.length));
    if (mapped) expect(html).toContain('Cargar reproductor de YouTube');
    expect(html).not.toMatch(/question-video-notify|question-video-coming-soon|Avísenme cuando esté disponible/);
  }
});

test('a denied clipboard request announces and focuses the canonical question link on each attempt', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText() {
          throw new DOMException('Clipboard access denied', 'NotAllowedError');
        },
      },
    });
  });
  const path = questionPath(publishedQuestions()[0]);
  const canonical = absoluteUrl(path);
  await page.goto(`${path}?origen=prueba#question-narration`);

  const share = page.getByRole('group', { name: 'Compartir', exact: true });
  const copy = share.getByRole('button', { name: 'Copiar enlace' });
  const link = share.getByRole('textbox', { name: 'Enlace', exact: true });
  for (const attempt of ['initial copy', 'retry']) {
    await copy.press('Enter');
    await expect(share.getByRole('status'), attempt).toHaveText('Copia el enlace manualmente.');
    await expect(link, attempt).toBeFocused();
    await expect(link, attempt).toHaveValue(canonical);
    await expect(link, attempt).toHaveJSProperty('selectionStart', 0);
    await expect(link, attempt).toHaveJSProperty('selectionEnd', canonical.length);
  }
});

test('Videos shows the complete library and can play a published question', async ({ page }) => {
  const questionCount = publishedQuestions().reduce((count, question) => count + (questionPlayback(question.number) ? 1 : question.videos?.length ?? 0), 0);
  await page.goto('/videos');
  const hero = page.locator('.design-video-hero-photo img');
  await expect(hero).toBeVisible();
  await expect.poll(() => hero.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  const cards = page.locator('.video-gallery-card');
  await expect(cards).toHaveCount(videoLibrary(key => key, 'es').length + questionCount);
  await page.getByRole('combobox', { name: 'Categoría de videos' }).selectOption('questions');
  await expect(cards).toHaveCount(questionCount);
  await page.getByRole('searchbox', { name: 'Buscar videos' }).fill('como se inicio el universo actual');
  await expect(cards).toHaveCount(1);
  await cards.first().getByRole('button', { name: /^Ver video/ }).click();
  if (questionPlayback(1)) {
    await expect(page.getByRole('dialog').getByText('Cargar reproductor de YouTube')).toBeVisible();
  } else await expect(page.getByRole('dialog').locator('video')).toHaveAttribute('src', /pregunta_1\/horizontal\.mp4$/);
});
