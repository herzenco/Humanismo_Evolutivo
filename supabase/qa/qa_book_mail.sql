begin;

create table if not exists public.qa_book_mail (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('thanks', 'invite')),
  email text not null references public.book_download_contacts(email) on delete cascade,
  book_id text not null,
  book_title text not null,
  dedupe_key text not null unique,
  created_at timestamptz not null default now(),
  attempted_at timestamptz,
  accepted_at timestamptz
);
create index if not exists qa_book_mail_pending on public.qa_book_mail(kind, created_at) where accepted_at is null;
alter table public.qa_book_mail enable row level security;
revoke all on public.qa_book_mail from public, anon, authenticated;
grant select, insert, update on public.qa_book_mail to service_role;

create table if not exists public.qa_amigos_mail_suppression (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.qa_amigos_mail_suppression enable row level security;
revoke all on public.qa_amigos_mail_suppression from public, anon, authenticated;
grant select, insert on public.qa_amigos_mail_suppression to service_role;

create table if not exists public.qa_amigos_mail_controls (
  singleton boolean primary key default true check (singleton),
  may_send boolean not null default false
);
alter table public.qa_amigos_mail_controls enable row level security;
revoke all on public.qa_amigos_mail_controls from public, anon, authenticated;
grant select on public.qa_amigos_mail_controls to service_role;
insert into public.qa_amigos_mail_controls (singleton) values (true) on conflict do nothing;

commit;
