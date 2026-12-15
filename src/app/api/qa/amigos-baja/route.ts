import { databaseForQaBookMail, verifyQaAmigosUnsubscribe } from '@/lib/qa-book-mail';

const headers = {
  'Cache-Control': 'private, no-store',
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex',
};

async function destination(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get('id') ?? '';
  const token = url.searchParams.get('token');
  const db = databaseForQaBookMail();
  if (!db || !verifyQaAmigosUnsubscribe(id, token)) return null;
  return { db, id };
}

function page(body: string) {
  return new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><title>Baja de invitaciones</title><main>${body}</main></html>`, { headers });
}

export async function GET(request: Request) {
  if (!await destination(request)) return new Response(null, { status: 404, headers });
  return page('<h1>Baja de invitaciones</h1><form method="post"><input type="hidden" name="List-Unsubscribe" value="One-Click"><button type="submit">Dejar de recibir invitaciones</button></form>');
}

export async function POST(request: Request) {
  const target = await destination(request);
  if (!target) return new Response(null, { status: 404, headers });
  const type = request.headers.get('content-type')?.split(';')[0];
  if (type !== 'application/x-www-form-urlencoded' && type !== 'multipart/form-data') {
    return new Response(null, { status: 415, headers });
  }
  const form = await request.formData().catch(() => null);
  if (form?.get('List-Unsubscribe') !== 'One-Click') return new Response(null, { status: 400, headers });

  const { db, id } = target;
  const { data: delivery, error } = await db.from('qa_book_mail').select('email').eq('id', id)
    .eq('kind', 'invite').maybeSingle();
  if (error) return new Response(null, { status: 503, headers });
  if (!delivery) return new Response(null, { status: 404, headers });
  const { error: suppressionError } = await db.from('qa_amigos_mail_suppression').upsert(
    { email: delivery.email }, { onConflict: 'email', ignoreDuplicates: true },
  );
  if (suppressionError) return new Response(null, { status: 503, headers });
  return page('<h1>Confirmamos tu baja</h1><p>Dejarás de recibir invitaciones a Amigos que Evolucionan.</p>');
}
