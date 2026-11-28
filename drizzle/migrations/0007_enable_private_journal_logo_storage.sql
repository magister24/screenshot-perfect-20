drop policy if exists "Authorized staff read journal files" on storage.objects;
drop policy if exists "Authorized staff upload owned journal files" on storage.objects;
drop policy if exists "Authorized staff update owned journal files" on storage.objects;
drop policy if exists "Authorized staff delete owned journal files" on storage.objects;

create policy "Authorized staff read journal files" on storage.objects
for select to authenticated
using (
  bucket_id in ('journal-logos', 'manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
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
      bucket_id = 'journal-logos'
      and (
        public.has_role(auth.uid(), 'admin'::public.app_role)
        or public.has_role(auth.uid(), 'editor'::public.app_role)
        or public.has_role(auth.uid(), 'reviewer'::public.app_role)
        or public.has_role(auth.uid(), 'finance'::public.app_role)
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
  bucket_id in ('journal-logos', 'manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and owner_id = (select auth.uid()::text)
  and (
    (bucket_id = 'manuscripts' and (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      or public.has_role(auth.uid(), 'editor'::public.app_role)
      or public.has_role(auth.uid(), 'reviewer'::public.app_role)
    ))
    or (bucket_id in ('journal-logos', 'templates', 'signatures', 'watermarks', 'backups') and (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      or public.has_role(auth.uid(), 'editor'::public.app_role)
    ))
  )
);

create policy "Authorized staff update owned journal files" on storage.objects
for update to authenticated
using (
  bucket_id in ('journal-logos', 'manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and auth.uid() is not null
  and (
    owner_id = (select auth.uid()::text)
    or public.has_role(auth.uid(), 'admin'::public.app_role)
    or public.has_role(auth.uid(), 'editor'::public.app_role)
  )
)
with check (
  bucket_id in ('journal-logos', 'manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and auth.uid() is not null
  and (
    (owner_id = (select auth.uid()::text) and (
      (bucket_id = 'manuscripts' and (
        public.has_role(auth.uid(), 'admin'::public.app_role)
        or public.has_role(auth.uid(), 'editor'::public.app_role)
        or public.has_role(auth.uid(), 'reviewer'::public.app_role)
      ))
      or (bucket_id in ('journal-logos', 'templates', 'signatures', 'watermarks', 'backups') and (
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
  bucket_id in ('journal-logos', 'manuscripts', 'templates', 'signatures', 'watermarks', 'backups')
  and auth.uid() is not null
  and (
    owner_id = (select auth.uid()::text)
    or public.has_role(auth.uid(), 'admin'::public.app_role)
    or public.has_role(auth.uid(), 'editor'::public.app_role)
  )
);

drop policy if exists "Journal staff read logo references" on public.system_settings;
create policy "Journal staff read logo references" on public.system_settings
for select to authenticated
using (
  key like 'journal_logo:%'
  and (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    or public.has_role(auth.uid(), 'editor'::public.app_role)
    or public.has_role(auth.uid(), 'reviewer'::public.app_role)
    or public.has_role(auth.uid(), 'finance'::public.app_role)
  )
);