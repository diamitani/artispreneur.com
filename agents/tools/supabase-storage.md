# Tool Specification: `supabase_storage`

**Identifier:** `supabase_storage`  
**Runtime:** Supabase JS SDK (`@supabase/supabase-js`)  
**Authorized Consumers:** All Agents  

---

## 1. Description
Provides secure, RLS-enforced persistence for deliverables, audio master files, DDEX metadata XMLs, EPK exports, and artist context vectors.

## 2. Interface Schema
```typescript
interface SupabaseStorageParams {
  bucket: "documents" | "audio" | "covers" | "exports";
  path: string; // e.g. `${artistId}/${docType}/${timestamp}.md`
  fileBuffer: Buffer | string;
  contentType: string;
}
```

## 3. Operational Guardrails
- **Row-Level Security (RLS):** Every upload must be keyed to the authenticated `artist_id` workspace. Cross-artist leakage is physically impossible at the database level.
- **Content-Type Validation:** Only allowed audio (WAV, FLAC, MP3 320), document (MD, PDF, DOCX), and image (PNG, JPG, SVG) mime types are accepted.
