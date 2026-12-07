-- 040: Campaign attribution entry fields (WS12). UNAPPLIED.
-- Production applies this by hand (Patrick), like 034/039.
--
-- Spec: Campaign Test Package Part 1 (1.1 UTM scheme, 1.2 agent_events
-- attribution). First touch inside a 30 day window wins and is stored
-- on the user record as the entry_* snapshot below; it is the join key
-- for the campaign scoreboard (cohort = signup week x entry_campaign).
-- Later touches are logged in agent_events, never credited here, and
-- app code never overwrites a non-null entry_campaign.
--
-- entry_artist_subtype is the signup-time snapshot of the spec's
-- artist_subtype (the profile's primary music subtype at signup, from
-- profiles.music_subtypes per 039). The live type stays on
-- music_subtypes; this column freezes what it was at entry.
--
-- C10 composition: referrer storage is NOT duplicated here. WS4b
-- (034) already stores profiles.referred_by_user_id + referral_code
-- (the referral_link_id) and the referrals table; the scoreboard joins
-- referred signups on those columns.
--
-- User ids are text to match profiles.user_id (002). Additive and
-- idempotent: safe to re-apply. Profiles already has RLS enabled with
-- service-role-only access (002); no new tables, no grant changes.

alter table public.profiles add column if not exists entry_campaign text
  check (entry_campaign is null or entry_campaign in (
    'c1_recover','c2_contracts','c3_epk','c4_worth','c5_label_os','c6_directory',
    'c7_daily_news','c8_free_ai_key','c9_academy','c10_points_referral',
    'c11_llc_ein','c12_mission_20k','60day_followers'
  ));
alter table public.profiles add column if not exists entry_source text;
alter table public.profiles add column if not exists entry_medium text;
alter table public.profiles add column if not exists entry_content text;
alter table public.profiles add column if not exists entry_landing_page text;
alter table public.profiles add column if not exists entry_artist_subtype text
  check (entry_artist_subtype is null or entry_artist_subtype in (
    'recording_artist','dj','producer','performing_artist','session_artist','songwriter'
  ));
alter table public.profiles add column if not exists entry_captured_at timestamptz;

-- Scoreboard cohort reads: entry campaign x signup week.
create index if not exists profiles_entry_campaign_idx
  on public.profiles (entry_campaign, created_at desc)
  where entry_campaign is not null;

comment on column public.profiles.entry_campaign is 'WS12 first-touch utm_campaign at signup (fixed c1..c12 set). Never overwritten once set.';
comment on column public.profiles.entry_artist_subtype is 'WS12 signup-time snapshot of the primary music subtype (039 music_subtypes[0] at signup).';
