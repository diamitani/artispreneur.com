/**
 * Roster workspace storage. Service-role client, so every query here is
 * filtered by the signed-in owner or artist, and an artist's records are read
 * only for the scopes they agreed to share (migrations 036 and 069).
 *
 * A failed read is reported as unavailable, never as an empty record: a
 * manager must not be told "no songs" when the songs could not be loaded.
 */
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getProfile } from "@/lib/entitlements";
import { catalogScopeError } from "@/lib/catana/workspace-safety";
import { canBeArtistVisible, type SpineFinding } from "@/lib/spine/types";
import {
  buildSnapshot, cleanScopes, seatLimit,
  type RosterContract, type RosterFinding, type RosterInvite, type RosterMemberInput, type RosterRecords, type RosterScope, type RosterSnapshot, type RosterSong, type Shared,
} from "./model";

export const INVITE_DAYS = 14;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export type RosterFailure = { ok: false; status: number; error: string };
type Result<T = object> = ({ ok: true } & T) | RosterFailure;
const fail = (status: number, error: string): RosterFailure => ({ ok: false, status, error });
const storage = () => fail(503, "The roster can't be reached right now. Nothing was changed. Please try again.");

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function limitFor(sb: SupabaseClient, userId: string): Promise<number> {
  return seatLimit(await getProfile(sb, userId).catch(() => null));
}

/* -------------------------------- workspace -------------------------------- */

async function findWorkspace(sb: SupabaseClient, ownerId: string): Promise<{ id: string; name: string } | null> {
  const { data, error } = await sb.from("label_workspaces").select("id,name").eq("owner_user_id", ownerId).maybeSingle();
  if (error) throw new Error("roster workspace read failed");
  return data ? { id: String(data.id), name: String(data.name) } : null;
}

/** Create the roster, or rename it when it exists. */
export async function saveWorkspace(sb: SupabaseClient, ownerId: string, name: string): Promise<Result> {
  const { error } = await sb.from("label_workspaces")
    .upsert({ owner_user_id: ownerId, name, updated_at: new Date().toISOString() }, { onConflict: "owner_user_id" });
  return error ? storage() : { ok: true };
}

/* ---------------------------------- records -------------------------------- */

async function loadCatalog(sb: SupabaseClient, artistId: string): Promise<Shared<RosterSong>> {
  // An account that holds several artists' songs can't be shown as one artist.
  if (await catalogScopeError(sb, artistId)) return "unavailable";
  const [tracks, splits] = await Promise.all([
    sb.from("catalog_tracks").select("id,title,isrc,status").eq("user_id", artistId).order("created_at", { ascending: false }).limit(1000),
    sb.from("catalog_splits").select("track_id,publishing_percentage,master_percentage,signature_status").eq("user_id", artistId).limit(5000),
  ]);
  if (tracks.error || splits.error) return "unavailable";
  const byTrack = new Map<string, RosterSong["splits"]>();
  for (const s of splits.data ?? []) {
    const list = byTrack.get(String(s.track_id)) ?? [];
    list.push({ publishing: Number(s.publishing_percentage) || 0, master: Number(s.master_percentage) || 0, status: String(s.signature_status) });
    byTrack.set(String(s.track_id), list);
  }
  return (tracks.data ?? []).map((t) => ({
    title: String(t.title), isrc: (t.isrc as string | null) ?? null, status: String(t.status), splits: byTrack.get(String(t.id)) ?? [],
  }));
}

async function loadRoyalties(sb: SupabaseClient, artistId: string): Promise<Shared<RosterFinding>> {
  // Only the latest check: an older run's gaps may already be fixed.
  const run = await sb.from("spine_audit_runs").select("id").eq("user_id", artistId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (run.error) return "unavailable";
  if (!run.data) return [];
  const { data, error } = await sb.from("spine_findings").select("title,severity,deadline,citation,artist_visible")
    .eq("user_id", artistId).eq("audit_run_id", run.data.id).limit(500);
  if (error) return "unavailable";
  return (data ?? [])
    .filter((f) => f.artist_visible && canBeArtistVisible(f as unknown as SpineFinding))
    .map((f) => ({
      title: String(f.title), severity: f.severity as RosterFinding["severity"], deadline: (f.deadline as string | null) ?? null,
      source: String((f.citation as { source?: string } | null)?.source ?? ""),
    }));
}

async function loadContracts(sb: SupabaseClient, artistId: string): Promise<Shared<RosterContract>> {
  const { data, error } = await sb.from("artist_contracts").select("title,status").eq("user_id", artistId).neq("status", "archived").limit(500);
  if (error) return "unavailable";
  return (data ?? []).map((c) => ({ title: String(c.title), status: String(c.status) }));
}

export async function loadSharedRecords(sb: SupabaseClient, artistId: string, scopes: RosterScope[]): Promise<RosterRecords> {
  const load = <T>(scope: RosterScope, read: () => Promise<Shared<T>>): Promise<Shared<T>> =>
    scopes.includes(scope) ? read().catch(() => "unavailable" as const) : Promise.resolve(null);
  const [catalog, royalties, contracts] = await Promise.all([
    load("catalog", () => loadCatalog(sb, artistId)),
    load("royalties", () => loadRoyalties(sb, artistId)),
    load("contracts", () => loadContracts(sb, artistId)),
  ]);
  return { catalog, royalties, contracts };
}

/* --------------------------------- snapshot -------------------------------- */

/** The manager's whole roster. Null when they have not made one. Throws when it can't be read. */
export async function loadRosterSnapshot(sb: SupabaseClient, ownerId: string, now = new Date()): Promise<RosterSnapshot | null> {
  const workspace = await findWorkspace(sb, ownerId);
  if (!workspace) return null;
  const [limit, members, invites] = await Promise.all([
    limitFor(sb, ownerId),
    sb.from("roster_members").select("id,artist_user_id,display_name,invited_email,scopes,consented_at")
      .eq("workspace_id", workspace.id).eq("status", "active").order("consented_at", { ascending: true }).limit(500),
    sb.from("roster_invites").select("id,artist_label,email,expires_at")
      .eq("workspace_id", workspace.id).eq("status", "pending").gt("expires_at", now.toISOString()).order("created_at", { ascending: true }).limit(500),
  ]);
  if (members.error || invites.error) throw new Error("roster read failed");
  // Longest-standing artists keep their seats if a plan shrinks; the rest pause.
  const loaded = await Promise.all((members.data ?? []).map(async (m, i): Promise<RosterMemberInput> => {
    const scopes = cleanScopes(m.scopes);
    return {
      memberId: String(m.id), name: String(m.display_name ?? m.invited_email ?? "Artist"), email: (m.invited_email as string | null) ?? null,
      scopes, since: (m.consented_at as string | null) ?? null,
      records: i < limit ? await loadSharedRecords(sb, String(m.artist_user_id), scopes) : null,
    };
  }));
  return buildSnapshot({
    workspace, limit, members: loaded, today: now.toISOString().slice(0, 10),
    invites: (invites.data ?? []).map((i): RosterInvite => ({ id: String(i.id), name: String(i.artist_label), email: String(i.email), expiresAt: String(i.expires_at) })),
  });
}

/* ---------------------------------- invites -------------------------------- */

export async function createInvite(sb: SupabaseClient, owner: { id: string; email?: string }, input: { email: string; name: string }): Promise<Result<{ path: string }>> {
  const email = input.email.toLowerCase();
  if (owner.email?.toLowerCase() === email) return fail(422, "That's your own email. Invite the artist's email instead.");
  const token = randomBytes(32).toString("base64url");
  const { data, error } = await sb.rpc("roster_create_invite", {
    p_owner: owner.id, p_email: email, p_label: input.name, p_token_hash: hashToken(token),
    p_seat_limit: await limitFor(sb, owner.id), p_expires: new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString(),
  });
  if (error) return storage();
  const result = (Array.isArray(data) ? data[0] : data)?.result;
  if (result === "no_workspace") return fail(409, "Name your roster first, then invite artists.");
  if (result === "no_seats") return fail(409, "All your seats are taken. Remove an artist or cancel an invite to free one.");
  return result === "created" ? { ok: true, path: `/app/roster/join/${token}` } : storage();
}

export async function cancelInvite(sb: SupabaseClient, ownerId: string, inviteId: string): Promise<Result> {
  const workspace = await findWorkspace(sb, ownerId).catch(() => undefined);
  if (workspace === undefined) return storage();
  if (!workspace) return fail(404, "That invite wasn't found.");
  const { data, error } = await sb.from("roster_invites").update({ status: "revoked" })
    .eq("id", inviteId).eq("workspace_id", workspace.id).eq("status", "pending").select("id");
  if (error) return storage();
  return data?.length ? { ok: true } : fail(404, "That invite wasn't found. It may have been accepted already.");
}

export type InviteView =
  | { state: "ready"; roster: string; inviter: string }
  | { state: "wrong_email" }
  | { state: "gone" }
  | { state: "unavailable" };

/** What the invited artist sees. A different account learns nothing about the roster. */
export async function viewInvite(sb: SupabaseClient, token: string, user: { id: string; email?: string }): Promise<InviteView> {
  if (!TOKEN.test(token)) return { state: "gone" };
  const { data, error } = await sb.from("roster_invites").select("email,status,expires_at,workspace_id").eq("token_hash", hashToken(token)).maybeSingle();
  if (error) return { state: "unavailable" };
  if (!data || data.status !== "pending" || new Date(String(data.expires_at)).getTime() <= Date.now()) return { state: "gone" };
  if (data.email !== user.email?.toLowerCase()) return { state: "wrong_email" };
  const ws = await sb.from("label_workspaces").select("name,owner_user_id").eq("id", data.workspace_id).maybeSingle();
  if (ws.error || !ws.data) return { state: "unavailable" };
  const inviter = await getProfile(sb, String(ws.data.owner_user_id)).catch(() => null);
  if (!inviter?.email) return { state: "unavailable" };
  return { state: "ready", roster: String(ws.data.name), inviter: inviter.email };
}

const ACCEPT_ERRORS: Record<string, [number, string]> = {
  not_found: [410, "This invite is no longer valid. Ask for a new link."],
  expired: [410, "This invite has expired. Ask for a new link."],
  wrong_email: [403, "This invite was made for a different email. Sign in with the email it was sent to."],
  own_roster: [409, "You can't join your own roster."],
  no_scopes: [422, "Choose at least one thing to share."],
  no_seats: [409, "This roster is full. Ask the person who invited you to free a seat."],
};

export async function acceptInvite(sb: SupabaseClient, user: { id: string; email?: string }, token: string, scopes: RosterScope[]): Promise<Result> {
  if (!TOKEN.test(token)) return fail(...ACCEPT_ERRORS.not_found);
  const { data: invite, error: readError } = await sb.from("roster_invites").select("workspace_id").eq("token_hash", hashToken(token)).maybeSingle();
  if (readError) return storage();
  if (!invite) return fail(...ACCEPT_ERRORS.not_found);
  const { data: ws, error: wsError } = await sb.from("label_workspaces").select("owner_user_id").eq("id", invite.workspace_id).maybeSingle();
  if (wsError || !ws) return storage();
  const { data, error } = await sb.rpc("roster_accept_invite", {
    p_token_hash: hashToken(token), p_user: user.id, p_email: user.email ?? "", p_scopes: scopes,
    p_seat_limit: await limitFor(sb, String(ws.owner_user_id)),
  });
  if (error) return storage();
  if (data === "accepted") return { ok: true };
  return ACCEPT_ERRORS[String(data)] ? fail(...ACCEPT_ERRORS[String(data)]) : storage();
}

/* ------------------------------- the artist's side ------------------------- */

export interface RosterAccess { memberId: string; roster: string; manager: string | null; scopes: RosterScope[]; since: string | null }

/** Every roster that can see this artist's records. Throws when it can't be read. */
export async function listAccess(sb: SupabaseClient, artistId: string): Promise<RosterAccess[]> {
  const { data, error } = await sb.from("roster_members").select("id,workspace_id,scopes,consented_at").eq("artist_user_id", artistId).eq("status", "active").limit(100);
  if (error) throw new Error("roster access read failed");
  return Promise.all((data ?? []).map(async (m) => {
    const ws = await sb.from("label_workspaces").select("name,owner_user_id").eq("id", m.workspace_id).maybeSingle();
    const manager = ws.data ? await getProfile(sb, String(ws.data.owner_user_id)).catch(() => null) : null;
    return { memberId: String(m.id), roster: String(ws.data?.name ?? "A roster"), manager: manager?.email ?? null, scopes: cleanScopes(m.scopes), since: (m.consented_at as string | null) ?? null };
  }));
}

/** Only the artist can change what is shared. */
export async function changeScopes(sb: SupabaseClient, artistId: string, memberId: string, scopes: RosterScope[]): Promise<Result> {
  const now = new Date().toISOString();
  const { data, error } = await sb.from("roster_members").update({ scopes, consented_at: now, updated_at: now })
    .eq("id", memberId).eq("artist_user_id", artistId).eq("status", "active").select("id");
  if (error) return storage();
  return data?.length ? { ok: true } : fail(404, "That roster wasn't found.");
}

/** The artist leaves, or the manager removes them. Either way access ends at once. */
export async function endMembership(sb: SupabaseClient, userId: string, memberId: string): Promise<Result> {
  const now = new Date().toISOString();
  const ended = { status: "removed", scopes: [], removed_at: now, removed_by: userId, updated_at: now };
  const left = await sb.from("roster_members").update(ended).eq("id", memberId).eq("artist_user_id", userId).eq("status", "active").select("id");
  if (left.error) return storage();
  if (left.data?.length) return { ok: true };
  const workspace = await findWorkspace(sb, userId).catch(() => undefined);
  if (workspace === undefined) return storage();
  if (!workspace) return fail(404, "That artist wasn't found.");
  const removed = await sb.from("roster_members").update(ended).eq("id", memberId).eq("workspace_id", workspace.id).eq("status", "active").select("id");
  if (removed.error) return storage();
  return removed.data?.length ? { ok: true } : fail(404, "That artist wasn't found.");
}
