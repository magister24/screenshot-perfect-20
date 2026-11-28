create type public.app_role as enum ('admin', 'editor', 'reviewer', 'finance', 'author');

create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Journal team member',
  email text not null unique,
  affiliation text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Profiles are readable by their owner" on public.profiles for select to authenticated using (auth.uid() = user_id);
create policy "Profiles are editable by their owner" on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
$$;
revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
create policy "Admins can read all roles" on public.user_roles for select to authenticated using (public.has_role(auth.uid(), 'admin'));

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
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Journal team member'),
    coalesce(new.email, '')
  )
  on conflict (user_id) do update set email = excluded.email;

  insert into public.user_roles (user_id, role)
  values (new.id, 'editor')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;
create trigger on_journal_user_created
after insert on auth.users
for each row execute function public.handle_new_journal_user();

create table public.journals (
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
grant select, insert, update, delete on public.journals to authenticated;
grant all on public.journals to service_role;
alter table public.journals enable row level security;
create policy "Signed-in users manage journals" on public.journals for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.articles (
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
  status text not null default 'Submitted' check (status in ('Submitted', 'Under Review', 'Revision', 'Accepted', 'Published', 'Rejected')),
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
grant select, insert, update, delete on public.articles to authenticated;
grant all on public.articles to service_role;
alter table public.articles enable row level security;
create policy "Signed-in users manage articles" on public.articles for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.reviewers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title text,
  affiliation text,
  email text not null,
  expertise text,
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.reviewers to authenticated;
grant all on public.reviewers to service_role;
alter table public.reviewers enable row level security;
create policy "Signed-in users manage reviewers" on public.reviewers for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.templates (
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
grant select, insert, update, delete on public.templates to authenticated;
grant all on public.templates to service_role;
alter table public.templates enable row level security;
create policy "Signed-in users manage templates" on public.templates for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.reviews (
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
grant select, insert, update, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "Signed-in users manage reviews" on public.reviews for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.loa_documents (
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
  status text not null default 'Approved' check (status in ('Approved', 'Revoked')),
  verification_token text not null unique default gen_random_uuid()::text,
  qr_hash text,
  created_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.loa_documents to authenticated;
grant all on public.loa_documents to service_role;
alter table public.loa_documents enable row level security;
create policy "Signed-in users manage LoA records" on public.loa_documents for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.invoices (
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
  status text not null default 'Unpaid' check (status in ('Unpaid', 'Partially Paid', 'Paid', 'Cancelled')),
  bank_info text,
  created_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.invoices to authenticated;
grant all on public.invoices to service_role;
alter table public.invoices enable row level security;
create policy "Signed-in users manage invoices" on public.invoices for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id text references public.invoices(id) on delete cascade,
  article_id text references public.articles(id) on delete set null,
  date date not null default current_date,
  amount numeric(14,2) not null,
  method text,
  sender_name text,
  ref_number text,
  status text not null default 'Verified',
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "Signed-in users manage payments" on public.payments for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.signatories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  affiliation text,
  active boolean not null default true,
  qr_mode text not null default 'dynamic',
  signature_image_url text,
  created_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.signatories to authenticated;
grant all on public.signatories to service_role;
alter table public.signatories enable row level security;
create policy "Signed-in users manage signatories" on public.signatories for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create table public.ai_providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  base_url text not null,
  selected_model text not null,
  status text not null default 'Inactive' check (status in ('Active', 'Inactive')),
  temperature numeric(3,2) not null default 0.3,
  created_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.ai_providers to authenticated;
grant all on public.ai_providers to service_role;
alter table public.ai_providers enable row level security;
create policy "Editors manage AI provider settings" on public.ai_providers for all to authenticated using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor')) with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create table public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  model_name text not null,
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  total_tokens integer not null default 0,
  estimated_cost_idr numeric(14,2) not null default 0,
  feature_used text,
  created_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.ai_usage_logs to authenticated;
grant all on public.ai_usage_logs to service_role;
alter table public.ai_usage_logs enable row level security;
create policy "Editors view AI usage" on public.ai_usage_logs for all to authenticated using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor')) with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create table public.system_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.system_settings to authenticated;
grant all on public.system_settings to service_role;
alter table public.system_settings enable row level security;
create policy "Editors manage system settings" on public.system_settings for all to authenticated using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor')) with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  user_id uuid,
  user_name text,
  timestamp timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "Editors manage audit logs" on public.audit_logs for all to authenticated using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor')) with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create table public.recycle_bin (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  entity_data jsonb not null,
  deleted_at timestamptz not null default timezone('utc', now())
);
grant select, insert, update, delete on public.recycle_bin to authenticated;
grant all on public.recycle_bin to service_role;
alter table public.recycle_bin enable row level security;
create policy "Editors manage recycle bin" on public.recycle_bin for all to authenticated using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor')) with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

create index articles_journal_id_idx on public.articles(journal_id);
create index articles_status_idx on public.articles(status);
create index reviews_article_id_idx on public.reviews(article_id);
create index loa_documents_article_id_idx on public.loa_documents(article_id);
create index invoices_article_id_idx on public.invoices(article_id);
create index payments_invoice_id_idx on public.payments(invoice_id);

create or replace function public.verify_document(_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  payload jsonb;
begin
  if _token is null or char_length(_token) > 160 then
    return null;
  end if;

  select jsonb_build_object(
    'documentType', 'Letter of Acceptance (LoA)',
    'documentNumber', l.loa_number,
    'journalName', coalesce(l.journal_name, 'Journal'),
    'articleTitle', l.title,
    'authors', l.authors_text,
    'volume', l.volume,
    'issue', l.issue,
    'year', l.year,
    'issueDate', l.date,
    'signatoryName', l.signatory_name,
    'signatoryRole', l.signatory_role,
    'status', case when l.status = 'Revoked' then 'REVOKED' else 'VALID & OFFICIAL' end
  ) into payload
  from public.loa_documents l
  where l.verification_token = _token or l.id = _token or l.loa_number = _token
  limit 1;
  if payload is not null then
    return payload || jsonb_build_object('hash', encode(digest(convert_to(payload::text, 'UTF8'), 'sha256'), 'hex'));
  end if;

  select jsonb_build_object(
    'documentType', 'Invoice Article Processing Charge (APC)',
    'documentNumber', i.invoice_number,
    'journalName', coalesce(i.journal_name, 'Journal'),
    'articleTitle', i.title,
    'authors', i.bill_to,
    'issueDate', i.issue_date,
    'totalAmount', i.total_amount,
    'status', case when i.status = 'Paid' then 'PAID & VERIFIED' else 'UNPAID' end,
    'signatoryName', 'Finance team',
    'signatoryRole', 'Journal finance'
  ) into payload
  from public.invoices i
  where i.id = _token or i.invoice_number = _token
  limit 1;
  if payload is not null then
    return payload || jsonb_build_object('hash', encode(digest(convert_to(payload::text, 'UTF8'), 'sha256'), 'hex'));
  end if;

  select jsonb_build_object(
    'documentType', 'Official Peer Review Report',
    'documentNumber', r.id,
    'journalName', 'Journal',
    'articleTitle', a.title,
    'authors', coalesce(a.authors->0->>'name', 'Author'),
    'issueDate', r.created_at::date,
    'signatoryName', r.reviewer_name,
    'signatoryRole', 'Peer reviewer',
    'status', 'VERIFIED REVIEW REPORT'
  ) into payload
  from public.reviews r
  left join public.articles a on a.id = r.article_id
  where r.id::text = _token or r.article_id = _token
  limit 1;
  if payload is not null then
    return payload || jsonb_build_object('hash', encode(digest(convert_to(payload::text, 'UTF8'), 'sha256'), 'hex'));
  end if;

  return null;
end;
$$;
revoke all on function public.verify_document(text) from public;
grant execute on function public.verify_document(text) to anon, authenticated;

create policy "Signed-in users read journal files" on storage.objects for select to authenticated using (bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups') and auth.uid() is not null);
create policy "Signed-in users upload journal files" on storage.objects for insert to authenticated with check (bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups') and auth.uid() is not null);
create policy "Signed-in users update journal files" on storage.objects for update to authenticated using (bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups') and auth.uid() is not null) with check (bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups') and auth.uid() is not null);
create policy "Signed-in users delete journal files" on storage.objects for delete to authenticated using (bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups') and auth.uid() is not null);