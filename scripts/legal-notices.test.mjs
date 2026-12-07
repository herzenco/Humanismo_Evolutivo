import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { legalFlags, legalMarkers, PRIVACY_PATH } from '../src/config/legal.ts';
import { secondaryConsent } from '../src/lib/secondary-consent.ts';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/')) {
      return next(new URL('../src/' + specifier.slice(2) + '.ts', import.meta.url).href, context);
    }
    return next(specifier, context);
  },
});

const {
  integralNotice,
  legalDraftMarks,
  simplifiedNotice,
  termsDocument,
  visibleText,
} = await import('../src/lib/legal/notices.ts');

test('secondary consent is true only for boolean true', () => {
  assert.equal(secondaryConsent(undefined), false);
  assert.equal(secondaryConsent(null), false);
  assert.equal(secondaryConsent(false), false);
  assert.equal(secondaryConsent('true'), false);
  assert.equal(secondaryConsent('on'), false);
  assert.equal(secondaryConsent(1), false);
  assert.equal(secondaryConsent(true), true);
});

test('legal pages keep the supplied Spanish text and drop drafting marks', () => {
  const integral = visibleText(integralNotice());
  const simplified = visibleText(simplifiedNotice());
  const terms = visibleText(termsDocument());
  for (const text of [integral, simplified, terms]) {
    assert.deepEqual(legalDraftMarks(text), []);
  }
  assert.match(integral, /Ley Federal de Protección de Datos Personales en Posesión de Particulares \(LFPDPPP\)/);
  assert.match(integral, /humanismoevolutivo@gmail\.com/);
  assert.match(integral, new RegExp(legalMarkers.legalForm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(integral, new RegExp(legalMarkers.notificationAddress.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(integral, new RegExp(legalMarkers.rfc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(integral, new RegExp(legalMarkers.professionalOrAcademicData.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(integral, /Última actualización: \[PENDIENTE: última actualización\]/);
  assert.doesNotMatch(integral, /Datos sensibles/);
  assert.doesNotMatch(integral, /así mismo, obtenemos información a través de otras fuentes/);
  assert.doesNotMatch(integral, /enlaces a otros portales/);
  assert.doesNotMatch(integral, /utiliza cookies y tecnologías de seguimiento/);
  assert.match(simplified, /AVISO DE PRIVACIDAD SIMPLIFICADO/);
  assert.match(simplified, /Última actualización: 30 de noviembre del 2026\./);
  assert.match(simplified, /Aviso de Privacidad Integral/);
  assert.doesNotMatch(simplified, /datos sensibles como/);
  assert.match(terms, /Última actualización: noviembre de 2026/);
  assert.match(terms, /pleno y expreso consentimiento/);
  assert.match(terms, /ya sea en forma total o parcial/);
  assert.match(terms, /www\.humanismoevolutivo\.com/);
  assert.doesNotMatch(terms, /noviembre de 2025/);
  assert.doesNotMatch(terms, /acepta plenamente estos términos/);
  assert.equal(legalFlags.thirdPartyDataSources, false);
  assert.equal(legalFlags.thirdPartySiteLinks, false);
  assert.equal(legalFlags.cookiesParagraph, false);
});

test('checked CHECAR passages render without the drafting note', () => {
  const text = visibleText(integralNotice({
    thirdPartyDataSources: true,
    thirdPartySiteLinks: true,
    cookiesParagraph: true,
  }));
  assert.match(text, /así mismo, obtenemos información a través de otras fuentes permitidas por la ley/);
  assert.match(text, /El sitio web puede contener enlaces a otros portales o plataformas de terceros/);
  assert.match(text, /utiliza cookies y tecnologías de seguimiento/);
  assert.match(text, /Código postal/);
  assert.deepEqual(legalDraftMarks(text), []);
});

test('the old privacy URL redirects permanently to the integral notice', () => {
  const source = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8');
  assert.match(source, /\['\/privacidad', '\/es\/privacidad', '\/en\/privacidad'\]/);
  assert.match(source, /destination: '\/aviso-de-privacidad'/);
  assert.match(source, /permanent: true/);
  assert.equal(PRIVACY_PATH, '/aviso-de-privacidad');
});
