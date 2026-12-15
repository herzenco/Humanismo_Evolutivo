import { databaseForQaBookMail, qaInvitationsMaySend, runQaBookInvitations } from '@/lib/qa-book-mail';
import { marketingQaOrigin, qaBookMailConfiguration, qaMailTokenMatches } from '@/lib/qa-book-mail-policy';

export const maxDuration = 120;

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };

export async function POST(request: Request) {
  const db = databaseForQaBookMail();
  if (!db) {
    if (request.headers.get('host') === new URL(marketingQaOrigin).host) {
      console.warn('Marketing QA book mail configuration unavailable', qaBookMailConfiguration());
    }
    return new Response(null, { status: 404, headers });
  }
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1] ?? null;
  if (!qaMailTokenMatches(token, process.env.QA_AMIGOS_JOB_TOKEN)) {
    return new Response(null, { status: 401, headers });
  }
  const dryRun = new URL(request.url).searchParams.get('mode') !== 'send' ||
    !await qaInvitationsMaySend(db);
  const counts = await runQaBookInvitations(db, dryRun);
  if (!counts) return Response.json({ ok: false }, { status: 503, headers });
  return Response.json({ dryRun, ...counts }, { headers });
}
