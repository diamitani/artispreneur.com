import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireVaultUser } from "@/lib/vault/api";
import { LAST_STEP, progress } from "@/lib/booking/sequence";
import { MAX_CONTACTS_PER_USER, contactFromRow } from "@/lib/contacts";
import { decryptSmtpPassword, sendSmtpEmail, validateSendInput } from "@/lib/email/smtp";
import { isValidSiteSlug } from "@/lib/epk/publish";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const noStore = { "Cache-Control": "private, no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

type VenueRow = { id: string; name: string; city: string | null; state: string | null; url: string | null; contact_email: string };

/** GET ?city=&state= — venues near the artist, their target list, kit link and mailboxes. */
export async function GET(req: NextRequest) {
  const auth = await requireVaultUser();
  if ("error" in auth) return auth.error;
  const { sb, user } = auth;
  const city = (req.nextUrl.searchParams.get("city") ?? "").replace(/[%_,()]/g, "").trim().slice(0, 60);
  const state = (req.nextUrl.searchParams.get("state") ?? "").trim().toUpperCase().slice(0, 2);

  const venueQuery = (inCity: boolean) => {
    // Untyped on purpose: the chained builder types recurse past TypeScript's limit.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = (sb.from("directory_listings") as any).select("id,name,city,state,url,contact_email,genre")
      .eq("category", "Venues").eq("state", state).not("contact_email", "is", null)
      .not("verification_status", "in", "(invalid,bounced)").order("name").limit(inCity ? 30 : 20);
    if (inCity) q = q.ilike("city", city);
    else if (city) q = q.not("city", "ilike", city);
    return q as PromiseLike<{ data: VenueRow[] | null; error: unknown }>;
  };
  const none = Promise.resolve({ data: [] as VenueRow[], error: null });
  const [local, wider, contacts, sends, kits, boxes, profile] = await Promise.all([
    state && city ? venueQuery(true) : none,
    state ? venueQuery(false) : none,
    sb.from("artist_contacts").select("*").eq("user_id", user.id).eq("role", "booker").order("created_at", { ascending: false }).limit(200),
    sb.from("booking_sends").select("contact_id,step,sent_at,channel").eq("user_id", user.id).limit(1000),
    sb.from("epk_packages").select("slug:package->website->>slug").eq("user_id", user.id)
      .filter("package->website->>published", "eq", "true").order("updated_at", { ascending: false }).limit(1),
    sb.from("user_smtp_accounts").select("id,from_address").eq("user_id", user.id),
    sb.from("artist_profiles").select("artist_name,genres,location_city,location_state").eq("user_id", user.id).limit(1).maybeSingle(),
  ]);
  if (contacts.error || sends.error || local.error || wider.error) return json({ error: "Couldn't load your booking board. Try again." }, 503);

  const slug = kits.data?.[0]?.slug;
  return json({
    venues: [...(local.data ?? []), ...(wider.data ?? [])].map((v) => ({
      id: v.id, name: v.name, city: v.city, state: v.state, url: v.url, email: v.contact_email,
    })),
    targets: (contacts.data ?? []).map((row) => {
      const contact = contactFromRow(row);
      const mine = (sends.data ?? []).filter((s) => s.contact_id === contact.id).map((s) => ({ step: s.step, sentAt: s.sent_at, channel: s.channel }));
      return { ...contact, listingId: row.directory_listing_id, sends: mine, progress: progress(mine, contact.stage) };
    }),
    epkUrl: typeof slug === "string" && isValidSiteSlug(slug) ? `https://www.artispreneur.com/sites/${slug}` : null,
    mailboxes: (boxes.data ?? []).map((b) => ({ id: b.id, from: b.from_address })),
    profile: {
      artistName: profile.data?.artist_name ?? "",
      genre: Array.isArray(profile.data?.genres) ? String(profile.data.genres[0] ?? "") : "",
      city: profile.data?.location_city ?? "",
      state: profile.data?.location_state ?? "",
    },
  });
}

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), listingId: z.string().uuid() }),
  z.object({
    action: z.literal("send"),
    contactId: z.string().uuid(),
    step: z.number().int().min(1).max(LAST_STEP),
    channel: z.enum(["mailbox", "self"]),
    mailboxId: z.string().uuid().optional(),
    subject: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(5000),
  }),
  z.object({ action: z.literal("stage"), contactId: z.string().uuid(), stage: z.enum(["replied", "won", "dead"]) }),
]);

/** Add a venue to targets, send (or record) one approved email, or close a target. */
export async function POST(req: NextRequest) {
  const auth = await requireVaultUser("folders");
  if ("error" in auth) return auth.error;
  const { sb, user } = auth;
  if (req.headers.get("origin") !== req.nextUrl.origin) return json({ error: "Use this page to do that." }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Check the fields and try again." }, 422);
  const input = parsed.data;

  if (input.action === "add") {
    const { data: v } = await sb.from("directory_listings").select("id,name,url,contact_email").eq("id", input.listingId).eq("category", "Venues").maybeSingle();
    if (!v) return json({ error: "That venue isn't in the directory." }, 404);
    const existing = await sb.from("artist_contacts").select("id").eq("user_id", user.id).eq("directory_listing_id", v.id).limit(1);
    if (existing.data?.length) return json({ ok: true });
    const { count } = await sb.from("artist_contacts").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count ?? 0) >= MAX_CONTACTS_PER_USER) return json({ error: "Your contact list is full." }, 409);
    const { error } = await sb.from("artist_contacts").insert({
      user_id: user.id, directory_listing_id: v.id, role: "booker", stage: "to_contact",
      name: String(v.name).slice(0, 120), email: v.contact_email, url: v.url ? String(v.url).slice(0, 500) : null,
    });
    return error ? json({ error: "Couldn't add that venue." }, 502) : json({ ok: true }, 201);
  }

  const { data: contact } = await sb.from("artist_contacts").select("id,email,stage").eq("id", input.contactId).eq("user_id", user.id).maybeSingle();
  if (!contact) return json({ error: "That target isn't on your list." }, 404);

  if (input.action === "stage") {
    const { error } = await sb.from("artist_contacts").update({ stage: input.stage, next_follow_up: null, updated_at: new Date().toISOString() }).eq("id", contact.id).eq("user_id", user.id);
    return error ? json({ error: "Couldn't update that target." }, 502) : json({ ok: true });
  }

  const past = await sb.from("booking_sends").select("step,sent_at").eq("contact_id", contact.id).eq("user_id", user.id);
  if (past.error) return json({ error: "Couldn't check what was already sent. Nothing was sent." }, 503);
  const next = progress((past.data ?? []).map((s) => ({ step: s.step, sentAt: s.sent_at })), contact.stage);
  if (next.nextStep !== input.step) return json({ error: "That step was already sent, or this target is closed." }, 409);
  if (!next.due) return json({ error: `This one is due ${next.dueOn}. Nothing was sent.` }, 409);
  const message = validateSendInput({ to: contact.email, subject: input.subject, text: input.body });
  if ("error" in message) return json({ error: message.error }, 422);
  if (/\[[^\]]{3,}\]/.test(input.body)) return json({ error: "Fill in or delete the [bracketed] line first." }, 422);

  let account: Parameters<typeof sendSmtpEmail>[0] | null = null;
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

  // Claim the step before sending, so a double click can't send twice.
  const claim = await sb.from("booking_sends").insert({ user_id: user.id, contact_id: contact.id, step: input.step,
    channel: input.channel, to_address: message.to, subject: message.subject }).select("id").single();
  if (claim.error || !claim.data) return json({ error: "That step is already going out." }, 409);
  if (account) {
    const result = await sendSmtpEmail(account, message);
    if (!result.ok) {
      await sb.from("booking_sends").delete().eq("id", claim.data.id);
      return json({ error: result.error ?? "Your mail server refused it. Nothing was sent." }, 502);
    }
  }
  const after = progress([{ step: input.step, sentAt: new Date().toISOString() }], "pitched");
  await sb.from("artist_contacts").update({ stage: "pitched", last_contacted_at: new Date().toISOString(),
    next_follow_up: after.dueOn, updated_at: new Date().toISOString() }).eq("id", contact.id).eq("user_id", user.id);
  return json({ ok: true });
}
