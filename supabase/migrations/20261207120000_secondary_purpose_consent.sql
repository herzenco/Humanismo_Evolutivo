-- Records an explicit secondary-purpose (marketing) consent flag.
-- A missing or not-true value is stored as false and never treated as consent.
-- Existing intake functions stay SECURITY DEFINER: that is what lets the
-- anonymous contact route and the service-role newsletter route write under
-- the current grants. No new function is added.
begin;

alter table public.contact_submissions
  add column if not exists secondary_consent boolean not null default false;

alter table public.book_download_contacts
  add column if not exists secondary_consent boolean not null default false;

alter table public.newsletter_subscriptions
  add column if not exists secondary_consent boolean;
update public.newsletter_subscriptions
  set secondary_consent = true
  where secondary_consent is null;
alter table public.newsletter_subscriptions
  alter column secondary_consent set default false,
  alter column secondary_consent set not null;

drop function public.submit_contact_submission(text, text, text, text, text, boolean, text);
create function public.submit_contact_submission(
  p_name text, p_email text, p_phone text, p_subject text, p_message text,
  p_consent boolean, p_locale text, p_secondary_consent boolean default false
) returns uuid
language plpgsql security definer set search_path='' as $$
declare new_id uuid;
begin
  if p_consent is not true then raise invalid_parameter_value using message = 'Consent required'; end if;
  insert into public.contact_submissions(name, email, phone, subject, message, consent, locale, secondary_consent)
  values (
    btrim(p_name), lower(btrim(p_email)), nullif(btrim(p_phone), ''), btrim(p_subject), btrim(p_message),
    true, case when p_locale = 'en' then 'en' else 'es' end, p_secondary_consent is true
  )
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.submit_contact_submission(text, text, text, text, text, boolean, text, boolean) from public;
grant execute on function public.submit_contact_submission(text, text, text, text, text, boolean, text, boolean) to anon, authenticated;

create or replace function public.list_contact_submissions()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not education_qa_private.is_admin() then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(row) order by row.created_at desc) from (
    select id, name, email, phone, subject, message, locale, created_at, secondary_consent
    from public.contact_submissions
    order by created_at desc
    limit 200
  ) row), '[]');
end $$;

drop function public.signup_newsletter(text, text, text, boolean, text, text, text);
create function public.signup_newsletter(
  p_email text, p_name text, p_locale text, p_consent boolean,
  p_ip_hash text, p_confirm_hash text, p_unsubscribe_hash text,
  p_secondary_consent boolean default false
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  address text := lower(btrim(p_email));
  current_row public.newsletter_subscriptions;
  email_hash text := encode(sha256(convert_to(address, 'UTF8')), 'hex');
begin
  if p_consent is not true or p_secondary_consent is not true
    or p_ip_hash is null or p_confirm_hash is null or p_unsubscribe_hash is null
    or p_ip_hash !~ '^[0-9a-f]{64}$' or p_confirm_hash !~ '^[0-9a-f]{64}$'
    or p_unsubscribe_hash !~ '^[0-9a-f]{64}$' then
    raise invalid_parameter_value;
  end if;
  perform pg_advisory_xact_lock(1, hashtext(p_ip_hash));
  if (select count(*) from public.newsletter_rate_events where kind = 'ip'
    and subject_hash = p_ip_hash and occurred_at > now() - interval '10 minutes') >= 5 then
    return 'limited';
  end if;
  delete from public.newsletter_rate_events where occurred_at <= now() - interval '1 day';
  insert into public.newsletter_rate_events (kind, subject_hash) values ('ip', p_ip_hash);

  perform pg_advisory_xact_lock(2, hashtext(email_hash));
  select * into current_row from public.newsletter_subscriptions where lower(email) = address for update;
  if current_row.status = 'confirmed'
    or (current_row.status = 'pending' and current_row.confirmation_sent_at > now() - interval '10 minutes')
    or (select count(*) from public.newsletter_rate_events where kind = 'email'
      and subject_hash = email_hash and occurred_at > now() - interval '1 day') >= 5 then
    return 'skip';
  end if;

  if current_row.status = 'pending'
    and current_row.confirmation_attempted_at > now() - interval '1 minute' then
    return 'busy';
  end if;

  insert into public.newsletter_subscriptions (email, name, locale, consented_at,
    confirm_token_hash, confirm_token_expires_at, confirmation_attempted_at, unsubscribe_token_hash,
    secondary_consent)
  values (address, nullif(btrim(p_name), ''), p_locale, now(), p_confirm_hash, now() + interval '48 hours', now(), p_unsubscribe_hash, true)
  on conflict (lower(email)) do update set
    name = excluded.name, locale = excluded.locale, status = 'pending',
    consented_at = now(), confirmed_at = null, unsubscribed_at = null,
    confirm_token_hash = excluded.confirm_token_hash,
    confirm_token_expires_at = excluded.confirm_token_expires_at,
    confirmation_sent_at = null, confirmation_attempted_at = now(), unsubscribe_token_hash = excluded.unsubscribe_token_hash,
    secondary_consent = true,
    resend_contact_id = null, resend_segment_id = null, resend_synced_at = null, updated_at = now();
  insert into public.newsletter_rate_events (kind, subject_hash) values ('email', email_hash);
  return 'send';
end $$;

drop function public.signup_newsletter_from_source(text, text, text, boolean, text, text, text, text);
create function public.signup_newsletter_from_source(
  p_email text, p_name text, p_locale text, p_consent boolean, p_ip_hash text,
  p_confirm_hash text, p_unsubscribe_hash text, p_source text,
  p_secondary_consent boolean default false
) returns text
language plpgsql security definer set search_path = '' as $$
declare outcome text;
begin
  if p_source is null or p_source !~ '^(boletin|pregunta-(3[5-9]|4[0-9]|5[01]))$' then raise invalid_parameter_value; end if;
  if p_secondary_consent is not true then raise invalid_parameter_value; end if;
  outcome := public.signup_newsletter(p_email, p_name, p_locale, p_consent, p_ip_hash, p_confirm_hash, p_unsubscribe_hash, true);
  if outcome = 'send' then
    update public.newsletter_subscriptions
      set signup_sources = case
        when p_source = any(signup_sources) then signup_sources
        else array_append(signup_sources, p_source)
      end
    where lower(email) = lower(btrim(p_email)) and confirm_token_hash = p_confirm_hash;
  elsif outcome = 'skip' then
    update public.newsletter_subscriptions
      set signup_sources = array_append(signup_sources, p_source)
    where lower(email) = lower(btrim(p_email)) and status in ('pending', 'confirmed')
      and not (p_source = any(signup_sources));
  end if;
  return outcome;
end $$;

drop function public.record_book_download_contact(text, text, text, text, text);
create function public.record_book_download_contact(
  p_email text, p_name text, p_book_id text, p_book_title text, p_ip_hash text,
  p_secondary_consent boolean default false
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  address text := lower(btrim(p_email));
  email_hash text := encode(sha256(convert_to(address, 'UTF8')), 'hex');
begin
  if address is null or address !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$'
    or p_book_id is null or p_book_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or char_length(p_book_id) > 120 or p_book_title is null or char_length(p_book_title) not between 1 and 200
  then raise invalid_parameter_value; end if;

  perform pg_advisory_xact_lock(4, hashtext(p_ip_hash));
  perform pg_advisory_xact_lock(5, hashtext(email_hash));
  if (select count(*) from public.book_download_rate_events where kind = 'ip' and subject_hash = p_ip_hash
    and occurred_at > now() - interval '10 minutes') >= 10
    or (select count(*) from public.book_download_rate_events where kind = 'email' and subject_hash = email_hash
    and occurred_at > now() - interval '1 hour') >= 10 then
    return false;
  end if;
  delete from public.book_download_rate_events where occurred_at <= now() - interval '1 hour';
  insert into public.book_download_rate_events (kind, subject_hash) values ('ip', p_ip_hash), ('email', email_hash);
  insert into public.book_download_contacts as contacts (email, name, books, secondary_consent)
    values (address, btrim(p_name), jsonb_build_object(p_book_id, p_book_title), p_secondary_consent is true)
    on conflict (email) do update set name = excluded.name, books = contacts.books || excluded.books,
      secondary_consent = excluded.secondary_consent,
      last_download_at = greatest(contacts.last_download_at, now());
  return true;
end $$;

revoke all on function public.signup_newsletter(text, text, text, boolean, text, text, text, boolean),
  public.signup_newsletter_from_source(text, text, text, boolean, text, text, text, text, boolean),
  public.record_book_download_contact(text, text, text, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.signup_newsletter(text, text, text, boolean, text, text, text, boolean),
  public.signup_newsletter_from_source(text, text, text, boolean, text, text, text, text, boolean),
  public.record_book_download_contact(text, text, text, text, text, boolean)
  to service_role;

commit;
