alter table public.signatories add column reviewer_id uuid;
alter table public.signatories add constraint signatories_reviewer_id_fkey foreign key (reviewer_id) references public.reviewers(id) on delete set null;
create index if not exists signatories_reviewer_id_idx on public.signatories(reviewer_id);
comment on column public.signatories.reviewer_id is 'Reviewer selected as the source for this QR signature.';