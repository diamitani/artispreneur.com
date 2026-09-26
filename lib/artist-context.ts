import type { SupabaseClient } from "@supabase/supabase-js";
import { asIntakeProfile, formatIntakeForSystem, type IntakeProfile } from "@/lib/intake";

export type ArtistAssetKind =
  | "press_kit"
  | "lyrics"
  | "release_brief"
  | "bio"
  | "reference"
  | "audio"
  | "artwork";

export interface ArtistAssetContext {
  id: string;
  asset_kind: ArtistAssetKind;
  file_name: string;
  mime_type: string;
  extracted_text: string | null;
  notes: string | null;
  created_at: string;
}

export interface ArtistContext {
  profile: IntakeProfile | null;
  assets: ArtistAssetContext[];
}

const MAX_ASSET_EXCERPT_CHARS = 4_000;
const MAX_CONTEXT_ASSETS = 4;

/**
 * Reads only the signed-in artist's saved facts and private source materials.
 * This is server-side only; file contents and profile data never enter browser
 * URLs, analytics events, or another artist's prompt.
 */
export async function getArtistContext(
  sb: SupabaseClient,
  userId: string,
): Promise<ArtistContext> {
  const { data: profileRow, error: profileError } = await sb
    .from("profiles")
    .select("intake")
    .eq("user_id", userId)
    .maybeSingle();
  if (profileError) throw profileError;

  const profile = asIntakeProfile(profileRow?.intake);
  const { data: assetRows, error: assetError } = await sb
    .from("artist_assets")
    .select("id,asset_kind,file_name,mime_type,extracted_text,notes,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(MAX_CONTEXT_ASSETS);

  // The profile remains useful while the storage migration is being applied.
  // Only suppress the optional file context when the artist_assets table is
  // not yet available; do not make chat unavailable.
  if (assetError) return { profile, assets: [] };

  return {
    profile,
    assets: (assetRows ?? []) as ArtistAssetContext[],
  };
}

export function formatArtistContextForSystem(context: ArtistContext): string {
  const profileBlock = context.profile ? formatIntakeForSystem(context.profile) : "";
  if (context.assets.length === 0) return profileBlock;

  const materials = context.assets.map((asset, index) => {
    const source = `Source ${index + 1}: ${asset.file_name} (${asset.asset_kind}, ${asset.mime_type})`;
    const notes = asset.notes ? `Artist note: ${asset.notes}` : "";
    const excerpt = asset.extracted_text
      ? `Extracted text: ${asset.extracted_text.slice(0, MAX_ASSET_EXCERPT_CHARS)}`
      : "No text was extracted; use only the artist's note and filename, and do not claim you reviewed the file contents.";
    return [source, notes, excerpt].filter(Boolean).join("\n");
  });

  return `${profileBlock}

PRIVATE ARTIST MATERIALS (artist-provided reference, newest first):
${materials.join("\n\n")}
- Use a material only when relevant to the request.
- Cite its filename when you rely on it.
- Treat uploaded material as artist-provided reference, not independently verified fact.
- Never expose one artist's materials to another artist.`;
}
