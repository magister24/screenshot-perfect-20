/*
===============================================================================
JURNALDESK — SUPABASE DATABASE SETUP (SINGLE FILE)
===============================================================================
Based on the current JurnalDesk repository schema and migrations 0000–0005.

HOW TO USE
1. Create a Supabase project.
2. Open SQL Editor > New query.
3. Paste this entire file and Run once.
4. Create your first Auth user in Authentication > Users.
5. Replace the email in the optional bootstrap block at the end, then run it
   separately to grant that account the admin role.

SAFETY
- Idempotent for normal repeated execution: tables, columns, indexes, buckets,
  triggers and policies are created/replaced safely.
- Does not delete existing tables or application data.
- Storage buckets are PRIVATE.
- No service_role key is needed in the browser.
- Public document verification RPC is intentionally disabled. The app's
  token-validated server function should handle public QR verification.
- RLS is enabled on all application tables.

IMPORTANT
- This script creates the database schema expected by the current repository.
- Team personnel are stored by the app in system_settings under the
  "team_personnel" key; there is no separate team_personnel table.
===============================================================================
*/

begin;

-- ---------------------------------------------------------------------------
-- 0. Extensions and role enum
-- ---------------------------------------------------------------------------
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

do $$
begin
  create type public.app_role as enum
    ('admin', 'editor', 'reviewer', 'finance', 'author');
exception
  when duplicate_object then null;
end
$$;

-- ---------------------------------------------------------------------------
-- 1. Common helper functions
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

-- SECURITY DEFINER is intentional here: it avoids recursive RLS evaluation
-- when policies check the caller's own role. search_path is locked down.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = _user_id
      and ur.role = _role
  );
$$;

revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Profiles and user roles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Journal team member',
  email text not null unique,
  affiliation text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

-- Create profile for new Auth users. Do NOT automatically grant admin/editor.
create or replace function public.handle_new_journal_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.profiles (user_id, full_name, email)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Journal team member'
    ),
    coalesce(new.email, '')
  )
  on conflict (user_id) do update
    set email = excluded.email;

  return new;
end;
$$;

revoke all on function public.handle_new_journal_user() from public, anon, authenticated;

drop trigger if exists on_journal_user_created on auth.users;
create trigger on_journal_user_created
after insert on auth.users
for each row execute function public.handle_new_journal_user();

-- ---------------------------------------------------------------------------
-- 3. Journals
-- ---------------------------------------------------------------------------

create table if not exists public.journals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null,
  code text not null unique,
  e_issn text,
  p_issn text,
  publisher text,
  address text,
  email text,
  phone text,
  website text,
  ojs_url text,
  scope text,
  language text not null default 'id',
  volume text not null default '1',
  issue text not null default '1',
  year text not null default to_char(current_date, 'YYYY'),
  month text,
  default_apc numeric(14,2) not null default 1500000,
  currency text not null default 'IDR',
  bank_info text,
  manager_name text,
  finance_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 4. Articles / manuscripts
-- ---------------------------------------------------------------------------

create table if not exists public.articles (
  id text primary key,
  journal_id uuid references public.journals(id) on delete set null,
  title text not null,
  english_title text,
  authors jsonb not null default '[]'::jsonb,
  abstract text,
  keywords text[],
  language text not null default 'id',
  field text,
  research_type text,
  method text,
  status text not null default 'Submitted'
    check (status in ('Submitted', 'Under Review', 'Revision', 'Accepted', 'Published', 'Rejected')),
  submission_date date not null default current_date,
  volume text,
  issue text,
  year text,
  notes text,
  tags text[],
  versions jsonb not null default '[]'::jsonb,
  extracted_metadata jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 5. Reviewers and templates
-- ---------------------------------------------------------------------------

create table if not exists public.reviewers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title text,
  affiliation text,
  email text not null,
  expertise text,
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('review', 'loa', 'invoice', 'certificate')),
  journal_id uuid references public.journals(id) on delete cascade,
  version text not null default '1.0',
  active boolean not null default true,
  filename text,
  file_url text,
  fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 6. Peer reviews
-- ---------------------------------------------------------------------------

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  article_id text references public.articles(id) on delete cascade,
  reviewer_type text not null default 'reviewer_1',
  reviewer_name text,
  depth text not null default 'moderate',
  language text not null default 'id',
  status text not null default 'Pending Approval',
  items jsonb not null default '[]'::jsonb,
  strengths text[],
  weaknesses text[],
  general_comments text,
  final_recommendation text,
  created_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 7. LoA documents
-- ---------------------------------------------------------------------------

create table if not exists public.loa_documents (
  id text primary key,
  article_id text references public.articles(id) on delete cascade,
  loa_number text not null unique,
  journal_name text,
  title text,
  authors_text text,
  volume text,
  issue text,
  year text,
  issue_month text,
  date date not null default current_date,
  signatory_name text,
  signatory_role text,
  status text not null default 'Approved'
    check (status in ('Approved', 'Revoked')),
  verification_token text not null unique default gen_random_uuid()::text,
  qr_hash text,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.loa_documents
  add column if not exists reviewer_id uuid;

-- ---------------------------------------------------------------------------
-- 8. Invoices and payments
-- ---------------------------------------------------------------------------

create table if not exists public.invoices (
  id text primary key,
  article_id text references public.articles(id) on delete cascade,
  invoice_number text not null unique,
  bill_to text,
  email text,
  journal_name text,
  title text,
  issue_date date not null default current_date,
  due_date date,
  currency text not null default 'IDR',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(14,2) not null default 0,
  discount numeric(14,2) not null default 0,
  tax numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null default 0,
  paid_amount numeric(14,2) not null default 0,
  remaining_amount numeric(14,2) not null default 0,
  status text not null default 'Unpaid'
    check (status in ('Unpaid', 'Partially Paid', 'Paid', 'Cancelled')),
  bank_info text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id text references public.invoices(id) on delete cascade,
  article_id text references public.articles(id) on delete set null,
  date date not null default current_date,
  amount numeric(14,2) not null check (amount > 0),
  method text,
  sender_name text,
  ref_number text,
  status text not null default 'Verified',
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 9. Signatories
-- ---------------------------------------------------------------------------

create table if not exists public.signatories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  affiliation text,
  active boolean not null default true,
  qr_mode text not null default 'dynamic',
  signature_image_url text,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.signatories
  add column if not exists reviewer_id uuid;

-- Add reviewer foreign keys safely (supports both clean and older projects).
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'signatories_reviewer_id_fkey'
      and conrelid = 'public.signatories'::regclass
  ) then
    alter table public.signatories
      add constraint signatories_reviewer_id_fkey
      foreign key (reviewer_id) references public.reviewers(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'loa_documents_reviewer_id_fkey'
      and conrelid = 'public.loa_documents'::regclass
  ) then
    alter table public.loa_documents
      add constraint loa_documents_reviewer_id_fkey
      foreign key (reviewer_id) references public.reviewers(id) on delete set null;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 10. AI configuration, settings, audit and recycle bin
-- ---------------------------------------------------------------------------

create table if not exists public.ai_providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  base_url text not null,
  selected_model text not null,
  status text not null default 'Inactive' check (status in ('Active', 'Inactive')),
  temperature numeric(3,2) not null default 0.3,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  model_name text not null,
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  total_tokens integer not null default 0,
  estimated_cost_idr numeric(14,2) not null default 0,
  feature_used text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.system_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  user_id uuid,
  user_name text,
  "timestamp" timestamptz not null default timezone('utc', now())
);

create table if not exists public.recycle_bin (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  entity_data jsonb not null,
  deleted_at timestamptz not null default timezone('utc', now())
);

-- ---------------------------------------------------------------------------
-- 11. Compatibility columns for existing installations
-- ---------------------------------------------------------------------------

alter table public.profiles add column if not exists affiliation text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.articles add column if not exists english_title text;
alter table public.articles add column if not exists authors jsonb not null default '[]'::jsonb;
alter table public.articles add column if not exists abstract text;
alter table public.articles add column if not exists keywords text[];
alter table public.articles add column if not exists language text not null default 'id';
alter table public.articles add column if not exists field text;
alter table public.articles add column if not exists research_type text;
alter table public.articles add column if not exists method text;
alter table public.articles add column if not exists submission_date date not null default current_date;
alter table public.articles add column if not exists volume text;
alter table public.articles add column if not exists issue text;
alter table public.articles add column if not exists year text;
alter table public.articles add column if not exists notes text;
alter table public.articles add column if not exists tags text[];
alter table public.articles add column if not exists versions jsonb not null default '[]'::jsonb;
alter table public.articles add column if not exists extracted_metadata jsonb;
alter table public.articles add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.signatories add column if not exists reviewer_id uuid;
alter table public.loa_documents add column if not exists reviewer_id uuid;

-- ---------------------------------------------------------------------------
-- 12. Indexes
-- ---------------------------------------------------------------------------

create index if not exists articles_journal_id_idx on public.articles(journal_id);
create index if not exists articles_status_idx on public.articles(status);
create index if not exists reviews_article_id_idx on public.reviews(article_id);
create index if not exists loa_documents_article_id_idx on public.loa_documents(article_id);
create index if not exists invoices_article_id_idx on public.invoices(article_id);
create index if not exists payments_invoice_id_idx on public.payments(invoice_id);
create index if not exists payments_article_id_idx on public.payments(article_id);
create index if not exists templates_journal_id_idx on public.templates(journal_id);
create index if not exists signatories_reviewer_id_idx on public.signatories(reviewer_id);
create index if not exists loa_documents_reviewer_id_idx on public.loa_documents(reviewer_id);
create index if not exists user_roles_user_id_idx on public.user_roles(user_id);
create index if not exists audit_logs_user_id_idx on public.audit_logs(user_id);
create index if not exists recycle_bin_entity_idx on public.recycle_bin(entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- 13. Updated-at triggers
-- ---------------------------------------------------------------------------

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_journals_updated_at on public.journals;
create trigger set_journals_updated_at before update on public.journals
for each row execute function public.set_updated_at();

drop trigger if exists set_articles_updated_at on public.articles;
create trigger set_articles_updated_at before update on public.articles
for each row execute function public.set_updated_at();

drop trigger if exists set_system_settings_updated_at on public.system_settings;
create trigger set_system_settings_updated_at before update on public.system_settings
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 14. Atomic invoice payment function
-- ---------------------------------------------------------------------------

create or replace function public.record_payment(
  _invoice_id text,
  _amount numeric,
  _method text default null,
  _sender_name text default null,
  _ref_number text default null,
  _notes text default null
)
returns public.payments
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  invoice_row public.invoices%rowtype;
  inserted_payment public.payments%rowtype;
  new_paid numeric(14,2);
  new_remaining numeric(14,2);
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
    or public.has_role(auth.uid(), 'finance')
  ) then
    raise exception 'Insufficient role to record payments' using errcode = '42501';
  end if;

  if _amount is null or _amount <= 0 then
    raise exception 'Payment amount must be greater than zero' using errcode = '22023';
  end if;

  select * into invoice_row
  from public.invoices
  where id = _invoice_id
  for update;

  if not found then
    raise exception 'Invoice not found' using errcode = 'P0002';
  end if;

  if invoice_row.status = 'Cancelled' then
    raise exception 'Cannot record payment for a cancelled invoice' using errcode = '22023';
  end if;

  new_paid := coalesce(invoice_row.paid_amount, 0) + _amount;
  new_remaining := greatest(0, invoice_row.total_amount - new_paid);

  update public.invoices
  set paid_amount = new_paid,
      remaining_amount = new_remaining,
      status = case
        when new_remaining = 0 then 'Paid'
        when new_paid > 0 then 'Partially Paid'
        else 'Unpaid'
      end
  where id = _invoice_id;

  insert into public.payments (
    invoice_id, article_id, amount, method, sender_name, ref_number, notes
  )
  values (
    _invoice_id, invoice_row.article_id, _amount,
    _method, _sender_name, _ref_number, _notes
  )
  returning * into inserted_payment;

  return inserted_payment;
end;
$$;

revoke all on function public.record_payment(text, numeric, text, text, text, text)
  from public, anon;
grant execute on function public.record_payment(text, numeric, text, text, text, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- 15. Public document verification RPC is intentionally disabled
-- ---------------------------------------------------------------------------
-- The repository's later migration explicitly deprecated verify_document().
-- Do not expose a public function that reveals document details by guessing
-- article IDs or invoice numbers. QR verification should use the app's
-- server-side token validation flow.
drop function if exists public.verify_document(text);

-- ---------------------------------------------------------------------------
-- 16. Grants and Row Level Security
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

grant select, insert, update, delete on
  public.journals,
  public.articles,
  public.reviewers,
  public.templates,
  public.reviews,
  public.loa_documents,
  public.invoices,
  public.payments,
  public.signatories,
  public.ai_providers,
  public.ai_usage_logs,
  public.system_settings,
  public.audit_logs,
  public.recycle_bin
to authenticated;

grant all on
  public.journals,
  public.articles,
  public.reviewers,
  public.templates,
  public.reviews,
  public.loa_documents,
  public.invoices,
  public.payments,
  public.signatories,
  public.ai_providers,
  public.ai_usage_logs,
  public.system_settings,
  public.audit_logs,
  public.recycle_bin
to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.journals enable row level security;
alter table public.articles enable row level security;
alter table public.reviewers enable row level security;
alter table public.templates enable row level security;
alter table public.reviews enable row level security;
alter table public.loa_documents enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.signatories enable row level security;
alter table public.ai_providers enable row level security;
alter table public.ai_usage_logs enable row level security;
alter table public.system_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.recycle_bin enable row level security;

-- Remove legacy permissive policies from the original migration.
do $$
declare
  p record;
begin
  for p in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles','user_roles','journals','articles','reviewers','templates',
        'reviews','loa_documents','invoices','payments','signatories',
        'ai_providers','ai_usage_logs','system_settings','audit_logs','recycle_bin'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end
$$;

-- Profiles: user can read/update their own profile; admins can read all.
create policy profiles_select_own_or_admin on public.profiles
for select to authenticated
using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

create policy profiles_update_own on public.profiles
for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Roles: users can read their own roles; admins can read/manage all roles.
create policy user_roles_select_own_or_admin on public.user_roles
for select to authenticated
using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

create policy user_roles_admin_insert on public.user_roles
for insert to authenticated
with check (public.has_role(auth.uid(), 'admin'));

create policy user_roles_admin_update on public.user_roles
for update to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

create policy user_roles_admin_delete on public.user_roles
for delete to authenticated
using (public.has_role(auth.uid(), 'admin'));

-- Shared editorial workspace tables: admin/editor full access.
create policy journals_admin_editor_all on public.journals
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy articles_admin_editor_all on public.articles
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy reviewers_admin_editor_all on public.reviewers
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy templates_admin_editor_all on public.templates
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

-- Reviewers can read assigned workspace manuscripts and manage review records.
create policy articles_reviewer_read on public.articles
for select to authenticated
using (public.has_role(auth.uid(), 'reviewer'));

create policy reviews_admin_editor_reviewer_all on public.reviews
for all to authenticated
using (
  public.has_role(auth.uid(), 'admin')
  or public.has_role(auth.uid(), 'editor')
  or public.has_role(auth.uid(), 'reviewer')
)
with check (
  public.has_role(auth.uid(), 'admin')
  or public.has_role(auth.uid(), 'editor')
  or public.has_role(auth.uid(), 'reviewer')
);

-- Document records: admin/editor full access; finance can read invoice records.
create policy loa_admin_editor_all on public.loa_documents
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy invoices_admin_editor_finance_all on public.invoices
for all to authenticated
using (
  public.has_role(auth.uid(), 'admin')
  or public.has_role(auth.uid(), 'editor')
  or public.has_role(auth.uid(), 'finance')
)
with check (
  public.has_role(auth.uid(), 'admin')
  or public.has_role(auth.uid(), 'editor')
  or public.has_role(auth.uid(), 'finance')
);

create policy payments_admin_editor_finance_all on public.payments
for all to authenticated
using (
  public.has_role(auth.uid(), 'admin')
  or public.has_role(auth.uid(), 'editor')
  or public.has_role(auth.uid(), 'finance')
)
with check (
  public.has_role(auth.uid(), 'admin')
  or public.has_role(auth.uid(), 'editor')
  or public.has_role(auth.uid(), 'finance')
);

create policy signatories_admin_editor_all on public.signatories
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

-- AI settings and logs are restricted to administrators and editors.
create policy ai_providers_admin_editor_all on public.ai_providers
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy ai_usage_logs_admin_editor_select on public.ai_usage_logs
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy ai_usage_logs_admin_editor_insert on public.ai_usage_logs
for insert to authenticated
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy system_settings_admin_editor_all on public.system_settings
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy audit_logs_admin_editor_select on public.audit_logs
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy audit_logs_admin_editor_insert on public.audit_logs
for insert to authenticated
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create policy recycle_bin_admin_editor_all on public.recycle_bin
for all to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

-- ---------------------------------------------------------------------------
-- 17. Supabase Storage buckets (all PRIVATE)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('journal-logos', 'journal-logos', false, 5242880,
    array['image/png','image/jpeg','image/webp']),
  ('manuscripts', 'manuscripts', false, 52428800,
    array['application/pdf','application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.oasis.opendocument.text']),
  ('templates', 'templates', false, 20971520,
    array['application/pdf','application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/png','image/jpeg','image/webp']),
  ('signatures', 'signatures', false, 5242880,
    array['image/png','image/jpeg','image/webp']),
  ('watermarks', 'watermarks', false, 5242880,
    array['image/png','image/jpeg','image/webp']),
  ('backups', 'backups', false, 104857600,
    array['application/zip','application/json','application/octet-stream'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

alter table storage.objects enable row level security;

-- Remove the older broad policies created by the original migration.
drop policy if exists "Signed-in users read journal files" on storage.objects;
drop policy if exists "Signed-in users upload journal files" on storage.objects;
drop policy if exists "Signed-in users update journal files" on storage.objects;
drop policy if exists "Signed-in users delete journal files" on storage.objects;

drop policy if exists jd_storage_read on storage.objects;
drop policy if exists jd_storage_insert on storage.objects;
drop policy if exists jd_storage_update on storage.objects;
drop policy if exists jd_storage_delete on storage.objects;

-- Authenticated users may read private app files. Storage still requires
-- a signed-in session; public URLs are not enabled.
create policy jd_storage_read on storage.objects
for select to authenticated
using (
  bucket_id in ('journal-logos','manuscripts','templates','signatures','watermarks','backups')
  and auth.uid() is not null
);

-- Only admin/editor/finance roles may upload files.
create policy jd_storage_insert on storage.objects
for insert to authenticated
with check (
  bucket_id in ('journal-logos','manuscripts','templates','signatures','watermarks','backups')
  and (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
    or public.has_role(auth.uid(), 'finance')
  )
);

create policy jd_storage_update on storage.objects
for update to authenticated
using (
  bucket_id in ('journal-logos','manuscripts','templates','signatures','watermarks','backups')
  and (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
    or public.has_role(auth.uid(), 'finance')
  )
)
with check (
  bucket_id in ('journal-logos','manuscripts','templates','signatures','watermarks','backups')
  and (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
    or public.has_role(auth.uid(), 'finance')
  )
);

create policy jd_storage_delete on storage.objects
for delete to authenticated
using (
  bucket_id in ('journal-logos','manuscripts','templates','signatures','watermarks','backups')
  and (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'editor')
  )
);

commit;

-- ---------------------------------------------------------------------------
-- 18. FIRST ADMIN ACCOUNT — RUN MANUALLY AFTER CREATING THE AUTH USER
-- ---------------------------------------------------------------------------
-- Replace the email below with the email of the account that should be admin.
-- Uncomment and run this block separately after this file succeeds.
--
-- insert into public.user_roles (user_id, role)
-- select id, 'admin'::public.app_role
-- from auth.users
-- where lower(email) = lower('YOUR_ADMIN_EMAIL@example.com')
-- on conflict (user_id, role) do nothing;
--
-- Optional: grant a second role to the same account if needed:
-- insert into public.user_roles (user_id, role)
-- select id, 'editor'::public.app_role
-- from auth.users
-- where lower(email) = lower('YOUR_ADMIN_EMAIL@example.com')
-- on conflict (user_id, role) do nothing;
--
-- CHECK:
-- select p.email, p.full_name, ur.role
-- from public.profiles p
-- left join public.user_roles ur on ur.user_id = p.user_id
-- order by p.email, ur.role;