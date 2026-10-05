-- Catalogue audio vault bucket.
--
-- The app (lib/catana/storage.ts) used to create this bucket lazily and hid any
-- failure, which left fresh projects with "Bucket not found" on every upload.
-- Creating it here makes the bucket part of the schema.
--
-- Private: the app reads and writes through authenticated server routes using
-- service_role (signed upload / signed read URLs), so no storage.objects
-- policies are needed for browsers.
--
-- NOTE: file_size_limit cannot exceed the project-level cap set in Supabase
-- Dashboard > Storage > Settings (Free plan caps at 50 MB). Raise that cap to
-- accept larger masters (up to the 150 MB set here).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'catalog-audio',
  'catalog-audio',
  false,
  157286400,
  array[
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav',
    'audio/flac', 'audio/x-flac', 'audio/aiff', 'audio/x-aiff',
    'audio/aac', 'audio/ogg', 'audio/mp4', 'audio/x-m4a',
    'application/octet-stream'
  ]
)
on conflict (id) do nothing;
