-- Artist directory profiles on the Talent Index: public image, links, stats.
-- Additive. Apply after 063/064. Private contact points stay private;
-- public_links exposes only external identifier URLs (website/social/music).
alter table public.talent_entities
  add column if not exists image_url text,
  add column if not exists image_source text,
  add column if not exists image_verified_at timestamptz;

create or replace view public.talent_entities_public as
select
  e.id, e.public_id, e.entity_type, e.canonical_name, e.status,
  e.city, e.region, e.country_code, e.summary, e.organization_name,
  e.availability, e.verification_status, e.confidence,
  e.completeness_score, e.contactability_score, e.last_verified_at,
  e.updated_at,
  coalesce((select array_agg(distinct a.alias) from public.talent_entity_aliases a where a.entity_id = e.id), array[]::text[]) as aliases,
  coalesce((select array_agg(distinct r.slug) from public.talent_entity_roles er join public.talent_roles r on r.id = er.role_id where er.entity_id = e.id), array[]::text[]) as roles,
  coalesce((select array_agg(distinct t.slug) from public.talent_entity_terms et join public.talent_taxonomy_terms t on t.id = et.term_id where et.entity_id = e.id and t.taxonomy = 'genre'), array[]::text[]) as genres,
  coalesce((select array_agg(distinct t.slug) from public.talent_entity_terms et join public.talent_taxonomy_terms t on t.id = et.term_id where et.entity_id = e.id and t.taxonomy = 'skill'), array[]::text[]) as skills,
  coalesce((select array_agg(distinct t.slug) from public.talent_entity_terms et join public.talent_taxonomy_terms t on t.id = et.term_id where et.entity_id = e.id and t.taxonomy = 'instrument'), array[]::text[]) as instruments,
  coalesce((select array_agg(distinct t.slug) from public.talent_entity_terms et join public.talent_taxonomy_terms t on t.id = et.term_id where et.entity_id = e.id and t.taxonomy = 'language'), array[]::text[]) as languages,
  exists (
    select 1 from public.talent_contact_points cp
     where cp.entity_id = e.id
       and cp.consent_status not in ('opted_out','do_not_contact')
       and cp.verification_status <> 'bounced'
       and (cp.lawful_basis is not null or cp.consent_status = 'consented')
       and (cp.value is not null or cp.route_entity_id is not null)
  ) as contact_route_exists,
  e.image_url,
  coalesce((
    select jsonb_agg(jsonb_build_object('scheme', i.scheme, 'url', i.url) order by i.scheme)
      from public.talent_external_identifiers i
     where i.entity_id = e.id and i.url is not null
       and i.scheme in ('website','soundcloud','instagram','spotify','youtube','facebook','twitter')
  ), '[]'::jsonb) as public_links,
  (
    select m.value from public.talent_metrics m
     where m.entity_id = e.id and m.metric = 'followers'
     order by m.observed_at desc limit 1
  ) as followers
from public.talent_entities e
where e.status not in ('hidden','merged');

comment on view public.talent_entities_public is
  'Music Talent Index public discovery surface. Public fields, image, public links and follower stats only; contact route exposed as boolean, never as a value.';
