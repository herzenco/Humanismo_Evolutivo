import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { PRIVACY_PATH } from '../src/config/legal.ts';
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
  simplifiedNotice,
  termsDocument,
  visibleText,
} = await import('../src/lib/legal/notices.ts');

test('secondary consent is true only for boolean true', () => {
  assert.equal(secondaryConsent(undefined), false);
  assert.equal(secondaryConsent(null), false);
  assert.equal(secondaryConsent(false), false);
  assert.equal(secondaryConsent('on'), false);
  assert.equal(secondaryConsent(1), false);
  assert.equal(secondaryConsent(true), true);
});

test('legal pages publish the confirmed data and retain the supplied Spanish wording', () => {
  const integral = visibleText(integralNotice());
  const simplified = visibleText(simplifiedNotice());
  const terms = visibleText(termsDocument());
  for (const text of [integral, simplified, terms]) {
    assert.doesNotMatch(text, /\[PENDIENTE:|<mark|~~/i);
  }
  for (const text of [integral, simplified]) {
    assert.match(text, /Humanismo Evolutivo, A\.C\./);
    assert.ok(text.includes('Boulevard Kukulcán, Manzana 29, Km 2.5, Lote D1A, Zona Hotelera, C.P. 77500, Cancún, Quintana Roo, México'));
    assert.match(text, /RFC HEV2604303W3/);
  }
  assert.match(integral, /Ley Federal de Protección de Datos Personales en Posesión de Particulares \(LFPDPPP\)/);
  assert.match(integral, /humanismoevolutivo@gmail\.com/);
  assert.match(integral, /Última actualización: noviembre de 2026/);
  const professionalOrAcademicData = [
    'Nivel de estudios',
    'Ocupación',
    'Institución educativa, cuando corresponda',
    'Edad o rango de edad',
    'Municipio y estado de residencia',
    'Curso o actividad en la que participa',
  ];
  assert.ok(integral.includes(professionalOrAcademicData.join('\n')));
  assert.match(simplified, /AVISO DE PRIVACIDAD SIMPLIFICADO/);
  assert.match(simplified, /Última actualización: 30 de noviembre del 2026\./);
  assert.match(simplified, /Aviso de Privacidad Integral/);
  assert.match(terms, /Última actualización: noviembre de 2026/);
  assert.match(integral, /Registro en nuestra base de datos/);
  assert.match(simplified, /Registro en nuestra base de datos/);
  assert.doesNotMatch(integral, /Registro en nuestra base datos/);
  assert.doesNotMatch(simplified, /Registro en nuestra base datos/);
  assert.match(terms, /11\. Contacto/);
  assert.doesNotMatch(terms, /11\.Contacto/);
  assert.match(terms, /propiedad de Humanismo Evolutivo, A\.C\./);
  assert.match(terms, /pleno y expreso consentimiento/);
  assert.match(terms, /ya sea en forma total o parcial/);
  assert.match(terms, /www\.humanismoevolutivo\.com/);
  assert.doesNotMatch(terms, /noviembre de 2025/);
  assert.doesNotMatch(terms, /acepta plenamente estos términos/);
});

test('both privacy notices state that the site does not collect sensitive personal data', () => {
  for (const notice of [integralNotice(), simplifiedNotice()]) {
    const text = visibleText(notice);
    assert.match(text, /^Datos personales sensibles\. La Fundación no recaba datos personales sensibles a través de este sitio\.$/m);
    assert.doesNotMatch(text, /Pendiente de confirmar si se recaban|Existe la posibilidad de recabar/i);
  }
});

test('ARCO and revocation references match the published headings and confirmed channels', () => {
  const notice = integralNotice();
  const text = visibleText(notice);
  assert.match(text, /conforme a la sección V, «Ejercicio de derechos ARCO», y su apartado «Para revocación de su consentimiento»/);
  assert.match(text, /^V\. Ejercicio de derechos ARCO\.$/m);
  assert.match(text, /^Para revocación de su consentimiento\.$/m);
  assert.match(text, /presentándola en el domicilio indicado en la sección I, «Responsable»/);
  assert.match(text, /^I\. Responsable\.$/m);
  assert.doesNotMatch(text, /numerales VIII y IX/);
  const arco = notice.blocks.find(block => block.type === 'p' && block.parts.some(part =>
    typeof part === 'string' && part.includes('ejercer sus derechos ARCO')));
  assert.ok(arco);
  assert.deepEqual(arco.parts.find(part => typeof part === 'object' && 'href' in part), {
    link: 'humanismoevolutivo@gmail.com', href: 'mailto:humanismoevolutivo@gmail.com',
  });
});

test('the integral notice publishes the supplied third-party and cookies passages', () => {
  const text = visibleText(integralNotice());
  assert.ok(text.includes('así mismo, obtenemos información a través de otras fuentes permitidas por la ley, tales como transferencias de terceros, tanto del territorio nacional como del extranjero'));
  assert.ok(text.includes('El sitio web puede contener enlaces a otros portales o plataformas de terceros. Fundación Humanismo Evolutivo no se responsabiliza por las prácticas de privacidad ni por el contenido de dichos sitios.'));
  assert.ok(text.includes('El sitio web humanismoevolutivo.com utiliza cookies y tecnologías de seguimiento para analizar el tráfico, personalizar contenidos y mejorar la experiencia del usuario.'));
  assert.match(text, /Código postal/);
});

test('the old privacy URL redirects permanently to the integral notice', () => {
  const source = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8');
  assert.match(source, /\['\/privacidad', '\/es\/privacidad', '\/en\/privacidad'\]/);
  assert.match(source, /destination: '\/aviso-de-privacidad'/);
  assert.match(source, /permanent: true/);
  assert.equal(PRIVACY_PATH, '/aviso-de-privacidad');
});
