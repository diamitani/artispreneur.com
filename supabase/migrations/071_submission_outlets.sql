-- 071: link a submission to the outlet it goes to and the song being sent.
-- Additive. artist_submissions stays server-only.
alter table public.artist_submissions
  add column if not exists directory_listing_id uuid references public.directory_listings (id) on delete set null,
  add column if not exists song_title text check (song_title is null or char_length(song_title) <= 160),
  add column if not exists song_link text check (song_link is null or char_length(song_link) <= 500),
  add column if not exists contact_email text check (contact_email is null or char_length(contact_email) <= 320),
  add column if not exists sent_channel text check (sent_channel is null or sent_channel in ('mailbox', 'self', 'form'));
create unique index if not exists artist_submissions_song_outlet_idx
  on public.artist_submissions (user_id, directory_listing_id, lower(song_title))
  where directory_listing_id is not null;
