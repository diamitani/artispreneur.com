/** Operator counts. PRO membership and song registrations are what artists told us, not verified. */
export interface Adoption { accounts: number; epkArtists: number; proArtists: number; songArtists: number; songs: number }

export function adoption(
  epks: { user_id: string | null }[],
  profiles: { user_id: string; intake: unknown; business_identity: unknown }[],
  songs: { user_id: string; work_key: string }[],
): Adoption {
  const inPro = profiles.filter((p) => {
    const saved = String((p.business_identity as { proAffiliation?: unknown } | null)?.proAffiliation ?? "").trim();
    const intake = String((p.intake as { proStatus?: unknown } | null)?.proStatus ?? "").trim();
    return /^yes/i.test(intake) || /ascap|bmi|sesac|socan|gmr|prs/i.test(saved);
  });
  return {
    accounts: profiles.length,
    epkArtists: new Set(epks.map((e) => e.user_id).filter(Boolean)).size,
    proArtists: inPro.length,
    songArtists: new Set(songs.map((s) => s.user_id)).size,
    songs: new Set(songs.map((s) => `${s.user_id}|${s.work_key}`)).size,
  };
}
