-- 010_desk_item_payload.sql — structured data for desk outputs that aren't
-- plain Markdown: HyperFrames video specs + cloud render status, and export
-- links (Google Slides/Docs, Canva). Run after 009. Idempotent.

alter table desk_items add column if not exists payload jsonb;

-- Make the new schema visible to the API immediately.
notify pgrst, 'reload schema';
