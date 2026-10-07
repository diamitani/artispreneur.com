/**
 * Artist Record — the server-side read model behind IA v2.
 *
 * "HubSpot for artists": one record per artist that every page and agent
 * reads. This module pulls the record together from the existing tables
 * (no new migrations): profiles.intake, artist_assets, catalog_tracks,
 * epk_packages, desk_items, directory_lists, artist_contracts (024). Every read fails soft: a
 * missing table or env var yields `null` ("unavailable"), never a fake 0.
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { asIntakeProfile, INTAKE_FIELDS, INTAKE_LABELS, type IntakeProfile } from "@/lib/intake";
import { ITEM_TYPES, type ItemType } from "@/lib/desks/config";
import { skillRunHref } from "@/lib/skills/run";

export interface RecentOutput {
  id: string;
  kind: "item" | "epk";
  title: string;
  typeLabel: string;
  status: string | null;
  updatedAt: string;
  href: string;
}

export interface NextAction {
  id: string;
  title: string;
  why: string;
  href: string;
  cta: string;
  minutes?: number;
}

export interface ArtistRecord {
  profile: IntakeProfile | null;
  artistName: string | null;
  filledFields: number;
  totalFields: number;
  counts: {
    materials: number | null;
    tracks: number | null;
    epks: number | null;
    outputs: number | null;
    lists: number | null;
    contracts: number | null;
  };
  completeness: number;
  recent: RecentOutput[];
  nextActions: NextAction[];
}

async function safeCount(
  sb: SupabaseClient,
  table: string,
  userColumn: string,
  userId: string,
): Promise<number | null> {
  try {
    const { count, error } = await sb.from(table).select("*", { count: "exact", head: true }).eq(userColumn, userId);
    return error ? null : count ?? 0;
  } catch {
    return null;
  }
}

function typeLabel(type: string): string {
  return (ITEM_TYPES as Record<string, string>)[type] ?? "Doc";
}

const PRO_DONE = /(ascap|bmi|sesac|gmr|socan|prs|registered|yes)/i;
const PRO_NOT = /(not yet|not registered|unregistered|\bno\b|don't|dont)/i;

export async function getArtistRecord(sb: SupabaseClient, userId: string): Promise<ArtistRecord> {
  let profile: IntakeProfile | null = null;
  try {
    const { data } = await sb.from("profiles").select("intake").eq("user_id", userId).maybeSingle();
    profile = asIntakeProfile(data?.intake);
  } catch {
    profile = null;
  }

  const [materials, tracks, epks, outputs, lists, contracts] = await Promise.all([
    safeCount(sb, "artist_assets", "user_id", userId),
    safeCount(sb, "catalog_tracks", "user_id", userId),
    safeCount(sb, "epk_packages", "user_id", userId),
    safeCount(sb, "desk_items", "user_id", userId),
    safeCount(sb, "directory_lists", "user_id", userId),
    safeCount(sb, "artist_contracts", "user_id", userId),
  ]);

  /* ---------------- recent outputs (desk items + EPKs, newest first) ---------------- */
  const recent: RecentOutput[] = [];
  try {
    const { data } = await sb
      .from("desk_items")
      .select("id,desk_id,type,title,status,updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(6);
    for (const row of data ?? []) {
      recent.push({
        id: row.id as string,
        kind: "item",
        title: (row.title as string) || "Untitled",
        typeLabel: typeLabel(row.type as ItemType),
        status: (row.status as string) ?? null,
        updatedAt: row.updated_at as string,
        href: `/app/desks/${row.desk_id as string}`,
      });
    }
  } catch {
    /* table not migrated yet */
  }
  try {
    const { data } = await sb
      .from("epk_packages")
      .select("id,package,updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(3);
    for (const row of data ?? []) {
      const pkg = (row.package ?? {}) as { inputs?: { artistName?: string }; templateType?: string };
      recent.push({
        id: row.id as string,
        kind: "epk",
        title: `${pkg.inputs?.artistName ?? "Artist"} — ${pkg.templateType ?? "EPK"}`,
        typeLabel: "EPK",
        status: null,
        updatedAt: row.updated_at as string,
        href: "/app/epk",
      });
    }
  } catch {
    /* table not migrated yet */
  }
  recent.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  /* ---------------- completeness ---------------- */
  const totalFields = INTAKE_FIELDS.length;
  const filledFields = profile ? INTAKE_FIELDS.filter((f) => (profile?.[f] ?? "").trim().length > 0).length : 0;
  const completeness = Math.round(
    (filledFields / totalFields) * 50 +
      ((materials ?? 0) > 0 ? 10 : 0) +
      ((tracks ?? 0) > 0 ? 15 : 0) +
      ((epks ?? 0) > 0 ? 15 : 0) +
      ((outputs ?? 0) > 0 ? 10 : 0),
  );

  /* ---------------- next actions, ranked by what unblocks the most ---------------- */
  const nextActions: NextAction[] = [];
  if (!profile) {
    nextActions.push({
      id: "intake",
      title: "Set up your artist record",
      why: "Every agent reads it, so you never type your name, links or goals twice.",
      href: "/intake",
      cta: "Start setup",
      minutes: 3,
    });
  }
  if ((epks ?? 0) === 0) {
    nextActions.push({
      id: "epk",
      title: "Build your EPK",
      why: "Bookers, press and brands decide from your press kit first.",
      href: skillRunHref("create-an-epk"),
      cta: "Build my EPK",
      minutes: 25,
    });
  }
  if (!profile || !PRO_DONE.test(profile.proStatus) || PRO_NOT.test(profile.proStatus)) {
    nextActions.push({
      id: "pro",
      title: "Register with a PRO",
      why: "Performance royalties can't reach you until you're registered.",
      href: skillRunHref("register-with-pro"),
      cta: "Register now",
      minutes: 15,
    });
  }
  if ((tracks ?? 0) > 0 && contracts === 0) {
    nextActions.push({
      id: "split-sheet",
      title: "Lock in your splits",
      why: "A signed split sheet right after the session prevents most royalty disputes. Your catalog fills it in.",
      href: "/app/vault/contracts/new?template=split-sheet",
      cta: "Create split sheet",
      minutes: 5,
    });
  }
  if ((tracks ?? 0) === 0) {
    nextActions.push({
      id: "catalog",
      title: "Add your first track to the catalog",
      why: "Your catalog powers splits, metadata checks and release plans.",
      href: "/app/catalog/upload",
      cta: "Upload a track",
      minutes: 5,
    });
  }
  nextActions.push({
    id: "bio",
    title: "Write your bio at every length",
    why: "One story, four lengths: tagline, short, Spotify and press.",
    href: skillRunHref("create-an-artist-bio"),
    cta: "Write my bio",
    minutes: 10,
  });
  nextActions.push({
    id: "ein",
    title: "Get your EIN",
    why: "The first step to a business bank account and getting paid like a company.",
    href: skillRunHref("get-ein"),
    cta: "Start EIN guide",
    minutes: 15,
  });

  return {
    profile,
    artistName: profile?.artistName?.trim() || null,
    filledFields,
    totalFields,
    counts: { materials, tracks, epks, outputs, lists, contracts },
    completeness,
    recent: recent.slice(0, 6),
    nextActions: nextActions.slice(0, 4),
  };
}

export { INTAKE_FIELDS, INTAKE_LABELS };
