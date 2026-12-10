-- The team preview looks up its skill in the real Artie registry, not the billing catalog.
-- No automatic keywords: regular chat routing stays unchanged. Keep any existing configured row.
insert into public.agent_skills (slug, name, description, version, spec, enabled)
values (
  'create-an-epk',
  'Electronic press kit',
  'Draft a private electronic press kit for the audience and using the evidence the artist supplies.',
  '1.0.0',
  jsonb_build_object(
    'keywords', '[]'::jsonb,
    'format', 'docx',
    'instructions', 'Prepare an evidence-based press kit draft for the stated audience: short artist bio, focus release, supplied links and verified highlights. Omit unverified credentials, metrics, venue relationships and quotes. List missing items for the artist to review. Do not send or publish.'
  ),
  true
)
on conflict (slug) do nothing;
