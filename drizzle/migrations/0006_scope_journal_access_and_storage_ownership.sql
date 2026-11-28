drop policy if exists "Signed-in users manage journals" on public.journals;
drop policy if exists "Signed-in users manage articles" on public.articles;
drop policy if exists "Signed-in users manage reviewers" on public.reviewers;
drop policy if exists "Signed-in users manage templates" on public.templates;
drop policy if exists "Signed-in users manage reviews" on public.reviews;
drop policy if exists "Signed-in users manage LoA records" on public.loa_documents;
drop policy if exists "Signed-in users manage invoices" on public.invoices;
drop policy if exists "Signed-in users manage payments" on public.payments;
drop policy if exists "Signed-in users manage signatories" on public.signatories;
drop policy if exists "Signed-in users read journal files" on storage.objects;
drop policy if exists "Signed-in users upload journal files" on storage.objects;
drop policy if exists "Signed-in users update journal files" on storage.objects;
drop policy if exists "Signed-in users delete journal files" on storage.objects;

create policy "Editors manage journals" on public.journals
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role));
create policy "Finance reads journals" on public.journals
for select to authenticated
using (public.has_role(auth.uid(), 'finance'::public.app_role));

create policy "Journal staff read articles" on public.articles
for select to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role) or public.has_role(auth.uid(), 'reviewer'::public.app_role) or public.has_role(auth.uid(), 'finance'::public.app_role));
create policy "Editors manage articles" on public.articles
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role));

create policy "Editors manage reviewers" on public.reviewers
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role));

create policy "Staff read templates" on public.templates
for select to authenticated
using (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  or public.has_role(auth.uid(), 'editor'::public.app_role)
  or (type = 'review' and public.has_role(auth.uid(), 'reviewer'::public.app_role))
  or (type = 'invoice' and public.has_role(auth.uid(), 'finance'::public.app_role))
);
create policy "Editors manage templates" on public.templates
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role));

create policy "Review team manages reviews" on public.reviews
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role) or public.has_role(auth.uid(), 'reviewer'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role) or public.has_role(auth.uid(), 'reviewer'::public.app_role));

create policy "Editors manage LoA records" on public.loa_documents
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role));

create policy "Finance team manages invoices" on public.invoices
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role) or public.has_role(auth.uid(), 'finance'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role) or public.has_role(auth.uid(), 'finance'::public.app_role));

create policy "Finance team manages payments" on public.payments
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role) or public.has_role(auth.uid(), 'finance'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role) or public.has_role(auth.uid(), 'finance'::public.app_role));

create policy "Editors manage signatories" on public.signatories
for all to authenticated
using (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role))
with check (public.has_role(auth.uid(), 'admin'::public.app_role) or public.has_role(auth.uid(), 'editor'::public.app_role));

create policy "Authorized staff read journal files" on storage.objects
for select to authenticated
using (
  bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and auth.uid() is not null
  and (
    owner_id = (select auth.uid()::text)
    or (
      bucket_id = 'manuscripts'
      and (
        public.has_role(auth.uid(), 'admin'::public.app_role)
        or public.has_role(auth.uid(), 'editor'::public.app_role)
        or public.has_role(auth.uid(), 'reviewer'::public.app_role)
      )
    )
    or (
      bucket_id in ('templates', 'signatures', 'watermarks', 'backups')
      and (
        public.has_role(auth.uid(), 'admin'::public.app_role)
        or public.has_role(auth.uid(), 'editor'::public.app_role)
      )
    )
  )
);
create policy "Authorized staff upload owned journal files" on storage.objects
for insert to authenticated
with check (
  bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and owner_id = (select auth.uid()::text)
  and (
    (bucket_id = 'manuscripts' and (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      or public.has_role(auth.uid(), 'editor'::public.app_role)
      or public.has_role(auth.uid(), 'reviewer'::public.app_role)
    ))
    or (bucket_id in ('templates', 'signatures', 'watermarks', 'backups') and (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      or public.has_role(auth.uid(), 'editor'::public.app_role)
    ))
  )
);
create policy "Authorized staff update owned journal files" on storage.objects
for update to authenticated
using (
  bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and auth.uid() is not null
  and (
    owner_id = (select auth.uid()::text)
    or public.has_role(auth.uid(), 'admin'::public.app_role)
    or public.has_role(auth.uid(), 'editor'::public.app_role)
  )
)
with check (
  bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and auth.uid() is not null
  and (
    (owner_id = (select auth.uid()::text) and (
      (bucket_id = 'manuscripts' and (
        public.has_role(auth.uid(), 'admin'::public.app_role)
        or public.has_role(auth.uid(), 'editor'::public.app_role)
        or public.has_role(auth.uid(), 'reviewer'::public.app_role)
      ))
      or (bucket_id in ('templates', 'signatures', 'watermarks', 'backups') and (
        public.has_role(auth.uid(), 'admin'::public.app_role)
        or public.has_role(auth.uid(), 'editor'::public.app_role)
      ))
    ))
    or public.has_role(auth.uid(), 'admin'::public.app_role)
    or public.has_role(auth.uid(), 'editor'::public.app_role)
  )
);
create policy "Authorized staff delete owned journal files" on storage.objects
for delete to authenticated
using (
  bucket_id in ('manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and auth.uid() is not null
  and (
    owner_id = (select auth.uid()::text)
    or public.has_role(auth.uid(), 'admin'::public.app_role)
    or public.has_role(auth.uid(), 'editor'::public.app_role)
  )
);