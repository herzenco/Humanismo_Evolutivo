import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EDUCATION_WAITLIST_URL,
  QA_MARKETING_ORIGIN,
  SITE_URL,
  absoluteUrl,
  educationAccess,
  siteOrigin,
} from '../src/lib/site.ts';
import { formatCalendarDate } from '../src/lib/format-date.ts';
import { QA_PROJECT_ID } from '../src/lib/qa-enabled.ts';

test('production origins stay on the public hosts when the QA gate is off', () => {
  const env = { VERCEL_PROJECT_ID: 'public-production-project' };
  assert.equal(siteOrigin(env), SITE_URL);
  assert.deepEqual(educationAccess(env), { portalOpen: false, url: EDUCATION_WAITLIST_URL });
  assert.deepEqual(educationAccess({}), educationAccess(env));
  assert.equal(SITE_URL, 'https://humanismoevolutivo.com');
  assert.equal(EDUCATION_WAITLIST_URL, 'https://educacion.humanismoevolutivo.com/');
});

test('QA origins switch when the existing QA gate is on', () => {
  assert.equal(siteOrigin({ QA_GATE_ENABLED: 'true' }), QA_MARKETING_ORIGIN);
  const signIn = { portalOpen: true, url: 'https://qa-educacion.humanismoevolutivo.com/auth' };
  assert.deepEqual(educationAccess({ QA_GATE_ENABLED: 'true' }), signIn);
  assert.equal(siteOrigin({ VERCEL_PROJECT_ID: QA_PROJECT_ID }), 'https://qa.humanismoevolutivo.com');
  assert.deepEqual(educationAccess({ VERCEL_PROJECT_ID: QA_PROJECT_ID }), signIn);
  assert.equal(siteOrigin({ QA_GATE_ENABLED: 'false' }), SITE_URL);
});

test('absoluteUrl uses the active environment origin', () => {
  const previous = {
    QA_GATE_ENABLED: process.env.QA_GATE_ENABLED,
    VERCEL_PROJECT_ID: process.env.VERCEL_PROJECT_ID,
  };
  try {
    delete process.env.QA_GATE_ENABLED;
    delete process.env.VERCEL_PROJECT_ID;
    assert.equal(absoluteUrl('/51preguntas/pregunta_1'), 'https://humanismoevolutivo.com/51preguntas/pregunta_1');
    process.env.QA_GATE_ENABLED = 'true';
    assert.equal(absoluteUrl('/51preguntas/pregunta_1'), 'https://qa.humanismoevolutivo.com/51preguntas/pregunta_1');
  } finally {
    if (previous.QA_GATE_ENABLED === undefined) delete process.env.QA_GATE_ENABLED;
    else process.env.QA_GATE_ENABLED = previous.QA_GATE_ENABLED;
    if (previous.VERCEL_PROJECT_ID === undefined) delete process.env.VERCEL_PROJECT_ID;
    else process.env.VERCEL_PROJECT_ID = previous.VERCEL_PROJECT_ID;
  }
});

test('date-only media values keep the stored calendar day in UTC-negative zones', () => {
  const previousTz = process.env.TZ;
  try {
    for (const zone of ['America/New_York', 'America/Cancun']) {
      process.env.TZ = zone;
      assert.equal(formatCalendarDate('2027-02-16'), '16 de febrero de 2027');
      assert.equal(formatCalendarDate('2025-10-28', 'es'), '28 de octubre de 2025');
      assert.equal(formatCalendarDate('2025-10-28', 'en'), 'October 28, 2025');
    }
  } finally {
    if (previousTz === undefined) delete process.env.TZ;
    else process.env.TZ = previousTz;
  }
});
