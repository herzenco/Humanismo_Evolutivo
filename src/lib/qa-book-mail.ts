import 'server-only';

import { createHmac } from 'node:crypto';
import { hashToken } from '@/lib/newsletter';
import { resendRequest } from '@/lib/newsletter-resend';
import { invitationDecision, marketingQaOrigin, qaBookMailEnvironment, qaBookMailRecipient, qaMailTokenMatches } from '@/lib/qa-book-mail-policy';
import { createNewsletterClient } from '@/lib/supabase/newsletter';

const educationQaUrl = 'https://tavasiesmjhvkwdpdukr.supabase.co';
const signupUrl = 'https://qa-educacion.humanismoevolutivo.com/auth?mode=signup';
const privacyUrl = `${marketingQaOrigin}/aviso-de-privacidad`;
const sender = 'Humanismo Evolutivo <notificaciones@mail.humanismoevolutivo.com>';

type Client = NonNullable<ReturnType<typeof createNewsletterClient>>;
type Mail = { id: string; email: string; book_title: string; kind: 'thanks' | 'invite' };

export function databaseForQaBookMail() {
  return qaBookMailEnvironment() ? createNewsletterClient() : null;
}

export async function qaInvitationsMaySend(db: Client) {
  if (process.env.QA_AMIGOS_INVITATIONS_ENABLED !== 'true' ||
      process.env.QA_AMIGOS_INVITATIONS_MODE !== 'send') return false;
  const { data, error } = await db.from('qa_amigos_mail_controls').select('may_send').eq('singleton', true).maybeSingle();
  return !error && data?.may_send === true;
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function unsubscribeSignature(id: string) {
  const key = process.env.QA_AMIGOS_UNSUBSCRIBE_SECRET;
  return key && key.length >= 32 ? createHmac('sha256', key).update(`aqe-qa:${id}`).digest('base64url') : null;
}

export function verifyQaAmigosUnsubscribe(id: string, token: string | null) {
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return false;
  return qaMailTokenMatches(token, unsubscribeSignature(id) ?? undefined);
}

async function reserve(db: Client, mail: Mail) {
  return db.from('qa_book_mail').update({ attempted_at: new Date().toISOString() })
    .eq('id', mail.id).is('attempted_at', null).select('id').maybeSingle();
}

async function deliver(db: Client, mail: Mail, content: object) {
  const response = await resendRequest('/emails', 'POST', { from: sender, to: [mail.email], ...content }, `marketing-qa/${mail.kind}/${mail.id}`);
  if (!response?.ok) {
    console.error('QA book email delivery failed', { kind: mail.kind, status: response?.status });
    return false;
  }
  const { error } = await db.from('qa_book_mail').update({ accepted_at: new Date().toISOString() }).eq('id', mail.id);
  if (error) console.error('QA book mail receipt could not be recorded', { kind: mail.kind, code: error.code });
  return true;
}

export async function queueQaBookMail(email: string, book: { id: string; title: string }, consent: boolean) {
  if (!qaBookMailRecipient(email)) return;
  const db = databaseForQaBookMail();
  if (!db) return;

  const rows = [];
  if (consent && process.env.QA_AMIGOS_INVITATIONS_ENABLED === 'true') rows.push({
    kind: 'invite', email, book_id: book.id, book_title: book.title, dedupe_key: hashToken(`invite:${email}`),
  });
  if (process.env.QA_BOOK_THANKS_ENABLED === 'true') rows.push({
    kind: 'thanks', email, book_id: book.id, book_title: book.title, dedupe_key: hashToken(`thanks:${email}:${book.id}`),
  });
  if (!rows.length) return;

  const { data, error } = await db.from('qa_book_mail').upsert(rows, { onConflict: 'dedupe_key', ignoreDuplicates: true })
    .select('id,email,kind,book_title');
  if (error) {
    console.error('QA book mail queue unavailable', { code: error.code });
    return;
  }
  const thanks = data?.find(row => row.kind === 'thanks') as Mail | undefined;
  if (!thanks) return;
  const { data: reserved } = await reserve(db, thanks);
  if (!reserved) return;

  await deliver(db, thanks, {
    subject: 'Gracias por descargar un libro de Humanismo Evolutivo',
    text: `Gracias por descargar «${book.title}». Esperamos que disfrutes la lectura.\n\nHumanismo Evolutivo`,
    html: `<h1>Gracias por tu interés</h1><p>Gracias por descargar «${escapeHtml(book.title)}». Esperamos que disfrutes la lectura.</p><p>Humanismo Evolutivo</p>`,
  });
}

async function checksFromEducation(email: string): Promise<boolean | null> {
  const key = process.env.QA_EDUCATION_PUBLISHABLE_KEY;
  const token = process.env.QA_AQE_MEMBERSHIP_TOKEN;
  if (!key?.startsWith('sb_publishable_') || !token) return null;
  const response = await fetch(`${educationQaUrl}/rest/v1/rpc/qa_has_amigos_registration`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_email: email, p_token: token }),
    cache: 'no-store',
    signal: AbortSignal.timeout(4000),
  }).catch(() => null);
  if (!response?.ok) return null;
  const value = await response.json().catch(() => null);
  return typeof value === 'boolean' ? value : null;
}

async function eligibility(db: Client, email: string) {
  const [lead, optOut, newsletter] = await Promise.all([
    db.from('book_download_contacts').select('secondary_consent,name').eq('email', email).maybeSingle(),
    db.from('qa_amigos_mail_suppression').select('email').eq('email', email).maybeSingle(),
    db.from('newsletter_subscriptions').select('status').eq('email', email).maybeSingle(),
  ]);
  if (lead.error || optOut.error || newsletter.error) return { decision: 'unavailable' as const };
  if (lead.data?.secondary_consent !== true) return { decision: 'noConsent' as const };
  if (optOut.data || newsletter.data?.status === 'unsubscribed') return { decision: 'suppressed' as const };
  const provider = await resendRequest(`/suppressions/${encodeURIComponent(email)}`, 'GET');
  const providerSuppression = provider?.ok ? true : provider?.status === 404 ? false : null;
  const alreadyRegistered = await checksFromEducation(email);
  return {
    decision: invitationDecision({ optedIn: true, localSuppression: false, alreadyRegistered, providerSuppression }),
    name: lead.data.name?.trim() || '',
  };
}

function invitationContent(mail: Mail, name: string, baja: string, owner: string, address: string) {
  const greeting = name ? `Hola ${name}:` : 'Hola:';
  const intro = `Hace poco descargaste «${mail.book_title}» en humanismoevolutivo.com. ¡Gracias por tu interés!`;
  const invitation = 'Te invitamos a unirte a Amigos que Evolucionan, la comunidad de Humanismo Evolutivo: un espacio para quienes quieren seguir explorando estas ideas, con biblioteca, eventos y novedades de la fundación. Es para personas de 18 años o más.';
  const reason = 'Recibes este correo porque descargaste un recurso en nuestro sitio y nos dejaste tu correo. Si prefieres no recibir más invitaciones, puedes darte de baja aquí:';
  const support = '¿Dudas? Escríbenos a soporte@humanismoevolutivo.com.';
  return {
    subject: 'Te invitamos a Amigos que Evolucionan',
    text: [greeting, intro, invitation, `Quiero registrarme: ${signupUrl}`, `${reason} ${baja}`,
      `Consulta nuestro Aviso de Privacidad: ${privacyUrl}\n${support}`, `Humanismo Evolutivo\n${owner} · ${address}`].join('\n\n'),
    html: `<p>${escapeHtml(greeting)}</p><p>${escapeHtml(intro)}</p><p>${invitation}</p><p><a href="${signupUrl}">Quiero registrarme</a></p><p>${reason} <a href="${escapeHtml(baja)}">${baja.replaceAll('&', '&amp;')}</a></p><p>Consulta nuestro Aviso de Privacidad: <a href="${privacyUrl}">${privacyUrl}</a><br>${support}</p><p>Humanismo Evolutivo<br>${escapeHtml(owner)} · ${escapeHtml(address)}</p>`,
    headers: { 'List-Unsubscribe': `<${baja}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

export async function runQaBookInvitations(db: Client, dryRun: boolean) {
  const counts = { eligible: 0, accepted: 0, failed: 0, registered: 0, suppressed: 0, unavailable: 0, noConsent: 0, outsideAllowlist: 0 };
  const owner = process.env.QA_AMIGOS_LEGAL_NAME?.trim();
  const address = process.env.QA_AMIGOS_LEGAL_ADDRESS?.trim();
  const { data, error } = await db.from('qa_book_mail').select('id,email,kind,book_title')
    .eq('kind', 'invite').is('attempted_at', null).order('created_at').limit(10);
  if (error) return null;

  for (const mail of data as Mail[]) {
    if (!qaBookMailRecipient(mail.email)) {
      counts.outsideAllowlist++;
      continue;
    }
    const result = await eligibility(db, mail.email);
    counts[result.decision]++;
    if (dryRun || result.decision !== 'eligible') continue;

    const signature = unsubscribeSignature(mail.id);
    if (!signature || !owner || !address || !await qaInvitationsMaySend(db)) {
      counts.unavailable++;
      continue;
    }
    const { data: reserved, error: reservationError } = await reserve(db, mail);
    if (!reserved) {
      if (reservationError) counts.failed++;
      continue;
    }
    const final = await eligibility(db, mail.email);
    if (final.decision !== 'eligible') {
      counts[final.decision]++;
      continue;
    }
    if (!await qaInvitationsMaySend(db)) {
      counts.unavailable++;
      continue;
    }
    const baja = `${marketingQaOrigin}/api/qa/amigos-baja?id=${mail.id}&token=${signature}`;
    const sent = await deliver(db, mail, invitationContent(mail, final.name, baja, owner, address));
    counts[sent ? 'accepted' : 'failed']++;
  }

  return counts;
}
