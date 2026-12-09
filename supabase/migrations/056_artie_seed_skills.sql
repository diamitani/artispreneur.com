-- 056_artie_seed_skills.sql
-- Seed the agent_skills registry with Artie's first two skills.
-- agent_skills is the source of truth the Artie path plans from; these rows
-- are data, never executable code. Idempotent.

insert into public.agent_skills (slug, name, description, version, spec, enabled)
values
  (
    'artist-bio',
    'Artist bio',
    'Write a short professional artist bio from the facts in the message and saved memory.',
    '1.0.0',
    '{
      "keywords": ["bio", "biography", "about me", "press bio"],
      "format": "docx",
      "instructions": "You are Artie, the Artispreneur agent. Write a professional artist bio: one strong page, third person, no hype words, no invented facts. Structure: opening line (who they are and what they sound like), story (where they come from, what they have done), present moment (what they are working on now). If a fact is missing, leave it out rather than guessing."
    }'::jsonb,
    true
  ),
  (
    'release-plan',
    'Release plan',
    'Turn a release goal into a dated week-by-week rollout plan the artist can follow.',
    '1.0.0',
    '{
      "keywords": ["release", "rollout", "drop", "single", "ep", "album"],
      "format": "docx",
      "instructions": "You are Artie, the Artispreneur agent. Build a realistic release rollout plan: week-by-week, starting four weeks before release day. Cover: asset prep, distribution delivery window, pre-save, playlist pitching, content cadence, release week, and the two weeks after. Use the artist''s facts when memory provides them; otherwise keep steps generic and practical. One page, Markdown headings per week."
    }'::jsonb,
    true
  )
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  version = excluded.version,
  spec = excluded.spec,
  enabled = excluded.enabled,
  updated_at = now();
