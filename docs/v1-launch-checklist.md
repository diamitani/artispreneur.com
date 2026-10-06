# V1 launch checklist

This is the ship gate for the new LinkedIn traffic. Do these in order; do not enable an unfinished capability by changing copy.

1. Apply `supabase/migrations/013_intake_profile.sql`, `015_artist_profile_assets.sql`, and `016_agent_feedback.sql` to the production Supabase project. Migration 015 creates the private `artist-assets` bucket; without it, uploads intentionally return a setup error rather than storing files somewhere unsafe.
2. Confirm Supabase Auth allows the production callback URL: `https://www.artispreneur.com/auth/callback`. Create a test account from the live sign-up page and confirm the email link returns to `/intake` without replaying the questionnaire.
3. Complete the short roadmap as the test account. Confirm `profiles.intake` contains at least artist name, genre, career stage, and primary goal. Open a new chat and verify the agent uses those facts naturally without inventing credits or releases.
4. Visit `/app/profile`, add an approved text bio or release brief under 10 MB, and start a new chat asking for a related task. Verify the response identifies the source by filename. Test an executable or a file larger than 10 MB and verify it is rejected.
5. From a second test account, verify neither the first account's profile nor its private asset names/content appear in chat or file-library responses.
6. Send a normal chat response, use 👍 and 👎 once each in test, and verify one bounded response excerpt per action lands in `agent_feedback`. This is the V2 feedback queue; do not store users' raw prompts there.
7. **The Artist Vault contracts.** Apply `supabase/migrations/024_artist_vault_contracts.sql` (adds `profiles.business_identity`, `artist_contracts`, `artist_contract_events`, and the private `artist-contracts` bucket). As test account A: save a business identity at `/app/vault/identity`, create a split sheet from a catalog track at `/app/vault/contracts/new?template=split-sheet`, confirm the Cover Sheet and Schedule A are filled, upload a signed PDF, and open it (the link must expire after 60 seconds). As test account B: request `/app/vault/contracts/<A's id>`, `/api/vault/contracts/<A's id>`, `/api/vault/contracts/<A's id>/download` and `/api/vault/contracts/<A's id>/signed`; every one must return 404. Confirm the anon key cannot `select` from `artist_contracts` or list the `artist-contracts` bucket.
8. Monitor daily for: successful signup, intake completion, profile saved, source upload, first agent reply, first document saved, and negative-feedback rate. Review the top negative-feedback examples weekly before adding V2 features.

## V1 boundaries

- The agent drafts, organizes, and recommends. It does not send outreach, publish, spend, file, sign, or connect sensitive services without a specific owner approval.
- Uploads are private and server-mediated. Text/Markdown/CSV/JSON content can be supplied to the agent in bounded excerpts. PDFs, DOCX, audio, and artwork are retained as private references with their filename and artist note until a reviewed extraction pipeline is added.
- V2 should be chosen from observed activation and feedback, not from new surface area: first stabilize account-backed conversations and deliverable history, then prioritize the most frequent failed job-to-be-done.
