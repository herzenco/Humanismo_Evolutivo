import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PhilosopherDisclaimer, philosopherDisclaimerCopy } from '../src/components/design/PhilosopherDisclaimer.ts';

test('the disclaimer component renders the exact Spanish and English strings', () => {
  for (const language of ['es', 'en']) {
    const html = renderToStaticMarkup(createElement(PhilosopherDisclaimer, { language }));
    const text = html.replace(/<[^>]+>/g, '');
    assert.equal(text, philosopherDisclaimerCopy[language]);
    assert.equal(html.includes(philosopherDisclaimerCopy[language]), true);
  }

  assert.equal(
    philosopherDisclaimerCopy.es,
    'Los personajes animados son una interpretación creativa; lo que dicen no representa los puntos de vista ni las opiniones de Platón, Aristóteles ni Sócrates.',
  );
  assert.equal(
    philosopherDisclaimerCopy.en,
    'The animated characters are a creative interpretation; what they say does not represent the views or opinions of Plato, Aristotle or Socrates.',
  );
});
