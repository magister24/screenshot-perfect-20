drop policy if exists "Admins can read all roles" on public.user_roles;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
$$;

revoke all on function public.handle_new_journal_user() from public, anon, authenticated;
revoke all on function public.verify_document(text) from authenticated;
grant execute on function public.verify_document(text) to anon;
comment on function public.verify_document(text) is 'Intentionally SECURITY DEFINER for public token-based document verification; returns only a limited document summary and keeps direct table reads unavailable to anonymous visitors.';

create index if not exists payments_article_id_idx on public.payments(article_id);
create index if not exists templates_journal_id_idx on public.templates(journal_id);