# Artist directory profiles and claim this listing

Patrick order Dec 20, 2026: add the 18,000 artist profiles to the artist
directory with claim this listing, using stats/links for image URLs.

## Master counts, counted Dec 20 from the local master workbook

Artists sheet: 18,041 artist records.
- Any public link: 18,005
- SoundCloud URLs: 9,980
- Instagram URLs: 8,282
- Website URLs: 2,562
- Spotify URLs: 50
- YouTube URLs: 20
- Facebook URLs: 18
- Followers stat present: 3,640
- Bio present: 5,364 (excluded from import pending rights review)
- Genre present: 5; city present: 4
- Direct image URL in any link/bio field: 9

Conclusion: the master does not carry artist photos. Profiles must not
fabricate or scrape images. Cards and profiles show a verified direct
image URL when present, otherwise black/gold initials. Image enrichment
is a separate, rights-checked step: resolve public profile links through
official oEmbed/OG metadata where the platform terms allow, store only
the image URL with source and verification timestamp (migration 065
image_url/image_source/image_verified_at), and let claimed artists
replace it with their own photo.

## What is built

- /artists gains "Artist listings from the Talent Index": searchable,
  paginated 48 per page (376 pages at 18,041), honest unavailable state
  until import, no sample artists shown as real.
- /talent-index/[publicId] profile: image or initials, followers stat,
  public links (website, SoundCloud, Instagram, Spotify, YouTube,
  Facebook, X), roles/genres/location, contact-route boolean only.
- Claim this listing on every unclaimed card and profile: signed-in
  claim with official-link evidence, matching-email auto-approve only
  with strong evidence, otherwise manual review queue
  (talent_claim_requests), correction path
  (talent_correction_requests). Nothing is sent or published on submit.
- Migration 065 (additive, after 063/064): image columns, public view
  adds image_url, public_links, followers. Server reads fall back to
  pre-065 columns until it applies.
- Import mapping: direct image URLs extracted to image_url, public
  links to talent_external_identifiers, followers to talent_metrics,
  report counts entitiesWithImageUrl and artistEntitiesWithPublicLink.
  Private emails/phones stay in talent_contact_points, never public.

## Blocked on Patrick

Production data still waits on the Supabase personal access token (or
SQL Editor apply) for migrations 063/064/065 plus the master import.
Until then the directory section shows the honest prepared state and
stats stay 503. No production write was made by this branch.
