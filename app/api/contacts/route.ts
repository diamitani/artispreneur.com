import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import {
  ContactCreateSchema,
  ContactUpdateSchema,
  MAX_CONTACTS_PER_USER,
  contactFromRow,
  rowFromInput,
} from "@/lib/contacts";

/**
 * /api/contacts — the artist's private mini CRM (migration 021).
 *
 * GET           list the signed-in artist's contacts
 * POST          add a contact
 * PATCH ?id=    update a contact (any subset of fields)
 * DELETE ?id=   remove a contact
 *
 * Every query is scoped to the signed-in user's id. If migration 021 has not
 * been applied yet, the route answers 503 with a plain message; nothing else
 * in the app depends on this table.
 */

const TABLE = "artist_contacts";

async function requireUser() {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ error: "Contacts are not configured yet." }, { status: 503 }) };
  }
  const user = await getRequestUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  const rate = await checkEndpointRateLimit(user.id, "contacts");
  if (!rate.allowed) {
    return {
      error: NextResponse.json(
        { error: `Too many requests. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      ),
    };
  }
  return { user };
}

/** Postgres "relation does not exist" (42P01) or PostgREST schema-cache miss (PGRST205). */
function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

function dbError(error: { code?: string } | null, fallback: string) {
  if (isMissingTable(error)) {
    return NextResponse.json({ error: "Contacts are not set up yet. Please try again soon." }, { status: 503 });
  }
  return NextResponse.json({ error: fallback }, { status: 502 });
}

function idFrom(req: NextRequest): string | null {
  const id = req.nextUrl.searchParams.get("id");
  return id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

export async function GET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { data, error } = await createServiceClient()
    .from(TABLE)
    .select("*")
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false })
    .limit(MAX_CONTACTS_PER_USER);
  if (error) return dbError(error, "Could not load your contacts.");
  return NextResponse.json({ contacts: (data ?? []).map(contactFromRow) });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const parsed = ContactCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Contact is invalid." }, { status: 422 });
  }

  const sb = createServiceClient();
  const { count, error: countError } = await sb
    .from(TABLE)
    .select("id", { count: "exact", head: true })
    .eq("user_id", auth.user.id);
  if (countError) return dbError(countError, "Could not save the contact.");
  if ((count ?? 0) >= MAX_CONTACTS_PER_USER) {
    return NextResponse.json({ error: `You can save up to ${MAX_CONTACTS_PER_USER} contacts.` }, { status: 409 });
  }

  const { data, error } = await sb
    .from(TABLE)
    .insert({ ...rowFromInput(parsed.data), user_id: auth.user.id })
    .select("*")
    .single();
  if (error || !data) return dbError(error, "Could not save the contact.");
  return NextResponse.json({ contact: contactFromRow(data) }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const id = idFrom(req);
  if (!id) return NextResponse.json({ error: "A valid contact id is required." }, { status: 400 });
  const parsed = ContactUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Contact is invalid." }, { status: 422 });
  }
  const changes = rowFromInput(parsed.data);
  if (Object.keys(changes).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const { data, error } = await createServiceClient()
    .from(TABLE)
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .maybeSingle();
  if (error) return dbError(error, "Could not update the contact.");
  if (!data) return NextResponse.json({ error: "Contact not found." }, { status: 404 });
  return NextResponse.json({ contact: contactFromRow(data) });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const id = idFrom(req);
  if (!id) return NextResponse.json({ error: "A valid contact id is required." }, { status: 400 });
  const { error } = await createServiceClient().from(TABLE).delete().eq("id", id).eq("user_id", auth.user.id);
  if (error) return dbError(error, "Could not delete the contact.");
  return NextResponse.json({ ok: true });
}
