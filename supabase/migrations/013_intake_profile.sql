-- 013_intake_profile.sql — Persist Intake questionnaire on profiles (founder ask)
--
-- Written by POST /api/intake (service role). Read by /api/chat to personalize
-- desk agents. Idempotent. Soft-launch: missing column → chat still works.

alter table public.profiles
  add column if not exists intake jsonb;

comment on column public.profiles.intake is
  'Intake questionnaire answers (artistName, genre, city, careerStage, proStatus, epkStatus, primaryGoal, bottleneck, completedAt). Source for desk-agent personalization.';
