import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";

const FeedbackSchema = z.object({
  sentiment: z.enum(["positive", "negative"]),
  responseExcerpt: z.string().trim().min(1).max(4_000),
  pagePath: z.string().startsWith("/").max(200).default("/app"),
});

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Feedback is unavailable right now." }, { status: 503 });
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = FeedbackSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Feedback payload is invalid." }, { status: 422 });
  if (parsed.data.pagePath.startsWith("//") || parsed.data.pagePath.includes("\\")) {
    return NextResponse.json({ error: "Feedback page path is invalid." }, { status: 422 });
  }
  const { error } = await createServiceClient().from("agent_feedback").insert({
    user_id: user.id,
    sentiment: parsed.data.sentiment,
    response_excerpt: parsed.data.responseExcerpt,
    page_path: parsed.data.pagePath,
  });
  if (error) return NextResponse.json({ error: "Could not record feedback." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
