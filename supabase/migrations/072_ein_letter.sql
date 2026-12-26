-- 072: keep the IRS confirmation letter (CP 575) with the artist's EIN record.
alter table public.artist_ein
  add column if not exists letter_file_id uuid references public.agent_files (id) on delete set null,
  add column if not exists letter_saved_at timestamptz;
alter table public.agent_files drop constraint if exists agent_files_source_check;
alter table public.agent_files add constraint agent_files_source_check
  check (source in ('create_file', 'epk_pdf', 'compile_deliverable', 'ein_letter'));
