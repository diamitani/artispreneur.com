import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireVaultUser } from "@/lib/vault/api";
import { decryptSmtpPassword, sendSmtpEmail, validateSendInput } from "@/lib/email/smtp";
import { isValidSiteSlug } from "@/lib/epk/publish";
import { MAX_SUBMISSIONS_PER_USER } from "@/lib/submissions";
import { OUTLET_CATEGORIES, onDomain, outletDomain } from "@/lib/submit/pitch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** GET ?kind=&q= — outlets from the directory, this artist's songs and submissions. */
export async function GET(req: NextRequest) {
  const auth = await requireVaultUser();
  if ("error" in auth) return auth.error;
  const { sb, user } = auth;
  const kindParam = req.nextUrl.searchParams.get("kind") ?? "playlist";
  const kind = kindParam in OUTLET_CATEGORIES ? (kindParam as keyof typeof OUTLET_CATEGORIES) : "playlist";
  const term = (req.nextUrl.searchParams.get("q") ?? "").replace(/[%_,()*]/g, " ").trim().slice(0, 60);
  let outlets = sb.from("directory_listings").select("id,name,url,contact_email")
    .eq("category", OUTLET_CATEGORIES[kind]).not("verification_status", "in", "(invalid,bounced)").order("contact_email", { nullsFirst: false }).order("name").limit(30);
  if (term) outlets = outlets.or(`name.ilike.%${term}%,description.ilike.%${term}%,city.ilike.%${term}%`);
  const [found, mine, tracks, kits, boxes, profile] = await Promise.all([
    outlets,
    sb.from("artist_submissions").select("id,title,status,url,song_title,song_link,contact_email,directory_listing_id,submitted_at")
      .eq("user_id", user.id).not("directory_listing_id", "is", null).order("created_at", { ascending: false }).limit(200),
    sb.from("catalog_tracks").select("title,dsp_links").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100),
    sb.from("epk_packages").select("slug:package->website->>slug").eq("user_id", user.id)
      .filter("package->website->>published", "eq", "true").order("updated_at", { ascending: false }).limit(1),
    sb.from("user_smtp_accounts").select("id,from_address").eq("user_id", user.id),
    sb.from("artist_profiles").select("artist_name,genres").eq("user_id", user.id).limit(1).maybeSingle(),
  ]);
  if (found.error || mine.error) return json({ error: "Couldn't load submissions. Try again." }, 503);
  const slug = kits.data?.[0]?.slug;
  return json({
    outlets: (found.data ?? []).map((o) => ({ id: o.id, name: o.name, url: o.url, email: o.contact_email })),
    submissions: mine.data ?? [],
    songs: (tracks.data ?? []).map((t) => t.title).filter(Boolean),
    epkUrl: typeof slug === "string" && isValidSiteSlug(slug) ? `https://www.artispreneur.com/sites/${slug}` : null,
    mailboxes: (boxes.data ?? []).map((b) => ({ id: b.id, from: b.from_address })),
    profile: {
      artistName: profile.data?.artist_name ?? "",
      genre: Array.isArray(profile.data?.genres) ? String(profile.data.genres[0] ?? "") : "",
    },
  });
}

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), listingId: z.string().uuid(), songTitle: z.string().trim().min(1).max(160), songLink: z.string().trim().url().max(500).startsWith("https://") }),
  z.object({ action: z.literal("find"), id: z.string().uuid() }),
  z.object({
    action: z.literal("send"), id: z.string().uuid(), channel: z.enum(["mailbox", "self", "form"]),
    mailboxId: z.string().uuid().optional(),
    subject: z.string().trim().max(200).default(""), body: z.string().trim().max(5000).default(""),
  }),
  z.object({ action: z.literal("status"), id: z.string().uuid(), status: z.enum(["accepted", "declined", "withdrawn"]) }),
]);

/** Add a song to an outlet, find the outlet's submission page, send or record one submission. */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const { sb, user } = auth;
  if (req.headers.get("origin") !== req.nextUrl.origin) return json({ error: "Use this page to do that." }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Check the song name and use a full https:// link." }, 422);
  const input = parsed.data;

  if (input.action === "add") {
    const { data: o } = await sb.from("directory_listings").select("id,name,category,url,contact_email").eq("id", input.listingId).maybeSingle();
    const kind = o && (Object.entries(OUTLET_CATEGORIES).find(([, c]) => c === o.category)?.[0]);
    if (!o || !kind) return json({ error: "That outlet isn't in the directory." }, 404);
    const { count } = await sb.from("artist_submissions").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count ?? 0) >= MAX_SUBMISSIONS_PER_USER) return json({ error: "Your submissions list is full." }, 409);
    const { error } = await sb.from("artist_submissions").insert({
      user_id: user.id, directory_listing_id: o.id, kind, status: "preparing",
      title: `${input.songTitle} to ${o.name}`.slice(0, 160), url: o.url ? String(o.url).slice(0, 500) : null,
      song_title: input.songTitle, song_link: input.songLink, contact_email: o.contact_email,
    });
    if (error?.code === "23505") return json({ ok: true });
    return error ? json({ error: "Couldn't add that outlet." }, 502) : json({ ok: true }, 201);
  }

  const { data: row } = await sb.from("artist_submissions").select("id,status,url,contact_email").eq("id", input.id).eq("user_id", user.id).maybeSingle();
  if (!row) return json({ error: "That submission isn't on your list." }, 404);

  if (input.action === "find") {
    const domain = outletDomain(row.url);
    const key = (process.env.EXA_AI_API_KEY?.trim() || process.env.EXA_API_KEY?.trim());
    if (!domain) return json({ pages: [], note: "This outlet has no website of its own to search." });
    if (!key) return json({ error: "Page search is unavailable right now." }, 503);
    const res = await fetch("https://api.exa.ai/search", {
      method: "POST", headers: { "content-type": "application/json", "x-api-key": key },
      body: JSON.stringify({ query: "how to submit music", includeDomains: [domain], numResults: 5, type: "auto" }),
      signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !Array.isArray(data?.results)) return json({ error: "Page search failed. Try again." }, 502);
    const pages = (data.results as { url?: unknown; title?: unknown }[])
      .flatMap((r) => typeof r.url === "string" && onDomain(r.url, domain) ? [{ url: r.url, title: String(r.title ?? r.url).slice(0, 120) }] : []);
    return json({ pages, note: pages.length ? "" : "No submission page found on their site." });
  }

  if (input.action === "status") {
    const { error } = await sb.from("artist_submissions").update({ status: input.status, updated_at: new Date().toISOString() }).eq("id", row.id).eq("user_id", user.id);
    return error ? json({ error: "Couldn't update that." }, 502) : json({ ok: true });
  }

  let message: { to: string; subject: string; text?: string } | null = null;
  let account: Parameters<typeof sendSmtpEmail>[0] | null = null;
  if (input.channel !== "form") {
    const checked = validateSendInput({ to: row.contact_email, subject: input.subject, text: input.body });
    if ("error" in checked) return json({ error: checked.error }, 422);
    if (/\[[^\]]{3,}\]/.test(input.body)) return json({ error: "Fill in or delete the [bracketed] line first." }, 422);
    message = checked;
  }
  if (input.channel === "mailbox") {
    const { data: box } = await sb.from("user_smtp_accounts").select("host,port,secure,username,password_enc,from_address,from_name")
      .eq("id", input.mailboxId ?? "00000000-0000-0000-0000-000000000000").eq("user_id", user.id).maybeSingle();
    if (!box) return json({ error: "Connect a mailbox first, or send it from your own email app." }, 422);
    try {
      account = { host: box.host, port: box.port, secure: box.secure, username: box.username,
        password: decryptSmtpPassword(user.id, box.password_enc), fromAddress: box.from_address,
        fromName: box.from_name ?? undefined, label: "" };
    } catch {
      return json({ error: "Reconnect your mailbox in Settings. Nothing was sent." }, 422);
    }
  }
  // Claim the row before sending, so a double click can't submit twice.
  const now = new Date().toISOString();
  const claim = await sb.from("artist_submissions").update({ status: "submitted", submitted_at: now, sent_channel: input.channel, updated_at: now })
    .eq("id", row.id).eq("user_id", user.id).in("status", ["idea", "preparing"]).select("id");
  if (claim.error || !claim.data?.length) return json({ error: "That one was already submitted." }, 409);
  if (account && message) {
    const result = await sendSmtpEmail(account, message);
    if (!result.ok) {
      await sb.from("artist_submissions").update({ status: "preparing", submitted_at: null, sent_channel: null }).eq("id", row.id).eq("user_id", user.id);
      return json({ error: result.error ?? "Your mail server refused it. Nothing was sent." }, 502);
    }
  }
  return json({ ok: true });
}
