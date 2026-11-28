alter table public.loa_documents add column reviewer_id uuid;
alter table public.loa_documents add constraint loa_documents_reviewer_id_fkey foreign key (reviewer_id) references public.reviewers(id) on delete set null;
create index if not exists loa_documents_reviewer_id_idx on public.loa_documents(reviewer_id);
comment on column public.loa_documents.reviewer_id is 'Reviewer selected as the source for this letter signer.';