# Uploads, OCR, downloads and account storage

How a file gets in, how the agents read it, how artists get it back out, and
how much they can keep.

## The path of a file

1. **Upload** (chat composer or the Files page): `POST /api/chat/attachments`
   checks sign-in, type, the plan's per-file size and daily count, **and the
   account storage quota**, records a pending `chat_attachments` row and
   returns a signed Supabase Storage URL. The browser PUTs the file straight
   to the private `chat-uploads` bucket (Vercel caps request bodies at 4.5 MB).
2. **Verify + read**: `POST /api/chat/attachments/[id]` re-reads the stored
   bytes, re-checks the real size against the plan and the storage quota,
   sniffs magic bytes, extracts text (PDF text layer via unpdf, DOCX via
   mammoth, CSV/TXT/MD as UTF-8), then **OCRs images and scanned PDFs**
   (`lib/chat/ocr.ts`) and marks the row ready. A failed check deletes the
   object and marks the row rejected.
3. **Use**: the chat sends extracted text as `<uploaded_file>` data; images
   and scans still go to a vision model on the current turn (unchanged), and
   the saved OCR text covers every other case: models that can't see (BYOK,
   free pool), earlier turns, files over the per-turn binary budget, and the
   `read_uploaded_document` tool.
4. **Library + download**: `/app/files` lists uploads and every file the
   agents made (`agent_files`: create_file PDFs/DOCX/XLSX/PPTX, EPK PDFs,
   compiled deliverables) with Download (owner check + 60-second signed URL)
   and Delete. EPK PDF exports from My EPKs now save a copy there too
   (replacing the previous copy of the same view).

## OCR

- Model: `AI_VISION_MODEL` (default `openai/gpt-4o-mini`) on the Vercel AI
  Gateway with the platform `AI_GATEWAY_API_KEY`. Off with
  `ATTACHMENT_OCR_ENABLED=false`.
- Skipped for artists who use their own AI key (their files don't go to our
  provider), files over 20 MB, and PDFs that already have a text layer.
- 40-second timeout. Failure never fails the upload.
- Stored text starts with an OCR header line so agents and people know to
  double-check names and numbers.

## Storage quota

One account-wide quota (`lib/storage/plans.ts`) across catalogue masters and
assets, uploads and generated files.

| Plan | Included |
| --- | --- |
| Free | 5 GB |
| All-Access | 50 GB |
| Pro | 200 GB |
| Label | 250 GB |

Add-ons (monthly subscriptions, **placeholder prices**, stacking):

| Add-on | Bytes | Placeholder price | Stripe lookup key |
| --- | --- | --- | --- |
| +100 GB | 100 GB | $4.99/mo | `storage_100gb_monthly` |
| +500 GB | 500 GB | $14.99/mo | `storage_500gb_monthly` |
| +1 TB | 1 TB | $24.99/mo | `storage_1tb_monthly` |

Limit = plan allowance (or `profiles.storage_limit_bytes` when an admin set it
higher) + active add-ons (`storage_addons`, status active/trialing/past_due).

Enforcement: uploads (chat, Files page, catalogue) are refused with a clear
message once they won't fit. Files the agents make are always saved (and
counted), so an artist never loses a deliverable; once over the limit, new
uploads stay paused until they delete files or add storage.

## Turning on storage add-ons (Patrick)

1. Approve or change the prices in `lib/storage/plans.ts` (`STORAGE_ADDONS`).
2. Apply `supabase/migrations/052_storage_addons.sql` in the Supabase SQL editor.
3. `npm run stripe:sync` (preview), then `npm run stripe:sync -- --apply`
   with the test key, then the live key. This creates the three recurring
   prices with the lookup keys above. Checkout finds them by lookup key.
4. Make sure the live Stripe webhook endpoint (`/api/billing/webhook`)
   receives `checkout.session.completed`, `customer.subscription.updated`
   and `customer.subscription.deleted` (and ideally
   `customer.subscription.created`).
5. Set `ARTISPRENEUR_STORAGE_ADDONS_ENABLED=true` in Vercel production and
   redeploy.
