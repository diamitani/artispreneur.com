import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbError, deskContext } from "@/lib/desks/server";
import { getOwnedItem, mergePayload } from "@/lib/desks/items";
import { markdownToSlides, slidesToMarkdown } from "@/lib/desks/slides";
import { executeTool, isConfigured, listConnectedAccounts } from "@/lib/composio";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

const Body = z.object({ target: z.enum(["googleslides", "googledocs", "canva"]) });
type Target = z.infer<typeof Body>["target"];

const LABELS: Record<Target, string> = {
  googleslides: "Google Slides",
  googledocs: "Google Docs",
  canva: "Canva",
};

/** Find the first plausible link to the created file in a tool response. */
function findUrl(data: unknown, target: Target): string | null {
  const seen = new Set<unknown>();
  const hosts = target === "canva" ? /canva\.com/ : /docs\.google\.com/;
  let byId: string | null = null;
  const walk = (v: unknown, key = ""): string | null => {
    if (v === null || v === undefined || seen.has(v)) return null;
    if (typeof v === "string") {
      if (/^https:\/\//.test(v) && hosts.test(v)) return v;
      if (!byId && /^[A-Za-z0-9_-]{20,}$/.test(v)) {
        if (/presentation_?id/i.test(key)) byId = `https://docs.google.com/presentation/d/${v}/edit`;
        else if (/document_?id/i.test(key)) byId = `https://docs.google.com/document/d/${v}/edit`;
      }
      return null;
    }
    if (typeof v !== "object") return null;
    seen.add(v);
    for (const [k, child] of Object.entries(v as Record<string, unknown>)) {
      const hit = walk(child, k);
      if (hit) return hit;
    }
    return null;
  };
  return walk(data) ?? byId;
}

/** POST — send a Library output to a connected app via Composio. */
export async function POST(req: NextRequest, { params }: { params: { id: string; itemId: string } }) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Unknown export target" }, { status: 422 });
  const target = parsed.data.target;

  const rate = await checkEndpointRateLimit(user.id, "services-run");
  if (!rate.allowed) {
    return NextResponse.json({ error: `Too many exports. Try again in ${rate.retryAfterSeconds}s.` }, { status: 429 });
  }
  if (!isConfigured()) {
    return NextResponse.json(
      { error: "App connections aren't set up yet (COMPOSIO_API_KEY missing)." },
      { status: 503 },
    );
  }

  const { data: item, error } = await getOwnedItem(sb, user.id, params.id, params.itemId);
  if (error) return dbError(error, "load the item");
  if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });

  const accounts = await listConnectedAccounts(user.id);
  const account = accounts.configured
    ? accounts.accounts.find((a) => a.toolkit_slug === target && a.status.toUpperCase() === "ACTIVE")
    : undefined;
  if (!account) {
    return NextResponse.json(
      { error: `Connect ${LABELS[target]} first.`, needs_connection: target },
      { status: 409 },
    );
  }

  const title = item.title.slice(0, 120);
  const result =
    target === "googleslides"
      ? await executeTool(user.id, "GOOGLESLIDES_CREATE_SLIDES_MARKDOWN", {
          connectedAccountId: account.id,
          args: { title, markdown_text: slidesToMarkdown(markdownToSlides(title, item.body)) },
        })
      : target === "googledocs"
        ? await executeTool(user.id, "GOOGLEDOCS_CREATE_DOCUMENT_MARKDOWN", {
            connectedAccountId: account.id,
            args: { title, markdown: item.body || title },
          })
        : await executeTool(user.id, "CANVA_POST_DESIGNS", {
            connectedAccountId: account.id,
            text: `Create a new Canva presentation design titled "${title.replace(/"/g, "'")}".`,
          });

  if (!result.configured) {
    return NextResponse.json({ error: "App connections aren't set up yet." }, { status: 503 });
  }
  if (!result.ok) {
    return NextResponse.json({ error: `${LABELS[target]}: ${result.error}` }, { status: 502 });
  }

  const url = findUrl(result.data, target);
  const exports = {
    ...((item.payload?.exports as Record<string, unknown> | undefined) ?? {}),
    [target]: { url, at: new Date().toISOString() },
  };
  await mergePayload(sb, user.id, item, { exports });
  return NextResponse.json({ ok: true, target, url });
}
