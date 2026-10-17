import { NextRequest } from "next/server";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";

/**
 * /api/newsletter/unsubscribe?token=... — one-click unsubscribe (migration 027).
 * GET so it works from an email client without JavaScript. Responds with a
 * minimal HTML confirmation page.
 */

const TABLE = "newsletter_subscribers";

function page(title: string, body: string, status = 200): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem;line-height:1.5"><h1 style="font-size:1.25rem">${title}</h1><p>${body}</p></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim() ?? "";
  if (!/^[0-9a-f]{64}$/.test(token)) {
    return page("Invalid link", "This unsubscribe link is not valid.", 400);
  }
  if (!isSupabaseConfigured()) {
    return page("Could not unsubscribe", "The unsubscribe service is not configured yet. Please try again soon.", 503);
  }
  const sb = createServiceClient();
  const { data, error } = await sb
    .from(TABLE)
    .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("unsubscribe_token", token)
    .select("id");
  if (error) {
    return page("Could not unsubscribe", "Something went wrong on our side. Please try again in a moment.", 502);
  }
  if (!data || data.length === 0) {
    return page("Link not found", "This unsubscribe link did not match a subscription.", 404);
  }
  return page("You are unsubscribed", "You have been removed from the Artispreneur newsletter list.");
}
