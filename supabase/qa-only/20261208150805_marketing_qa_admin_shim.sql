-- QA ONLY. Do not apply to production. Applied on Dec 8, 2026 to the shared QA Supabase project
-- (version 20261208150805, name marketing_qa_admin_shim).
-- Marketing QA on the education QA project: the marketing contact migrations
-- reference education_qa_private.is_admin(), which this project does not have.
-- This shim denies admin reads of marketing contact rows. It touches no
-- existing education object.
create schema if not exists education_qa_private;
revoke all on schema education_qa_private from public;
create function education_qa_private.is_admin() returns boolean
language sql stable set search_path = '' as $$ select false $$;
revoke all on function education_qa_private.is_admin() from public;
