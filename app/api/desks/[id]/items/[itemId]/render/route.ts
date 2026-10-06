import { NextRequest, NextResponse } from "next/server";
import { dbError, deskContext } from "@/lib/desks/server";
import { getOwnedItem, mergePayload } from "@/lib/desks/items";
import { VIDEO_FORMATS, isVideoPayload, normalizeSpec } from "@/lib/video/hyperframes";
import { buildProjectZip } from "@/lib/video/project";
import { HeygenError, getCloudRender, isHeygenConfigured, submitCloudRender } from "@/lib/video/heygen";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

type Params = { params: { id: string; itemId: string } };

const NOT_CONFIGURED = {
  error:
    "Cloud rendering isn't set up yet. Add HEYGEN_API_KEY in Vercel, or download the project and run `npm run render` on your computer.",
  setup: "HEYGEN_API_KEY",
};

/** POST — send the video to HeyGen cloud rendering (HyperFrames). */
export async function POST(_req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const rate = await checkEndpointRateLimit(user.id, "services-run");
  if (!rate.allowed) {
    return NextResponse.json({ error: `Too many renders. Try again in ${rate.retryAfterSeconds}s.` }, { status: 429 });
  }

  const { data: item, error } = await getOwnedItem(sb, user.id, params.id, params.itemId);
  if (error) return dbError(error, "load the video");
  if (!item || !isVideoPayload(item.payload)) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }
  if (!isHeygenConfigured()) return NextResponse.json(NOT_CONFIGURED, { status: 503 });

  const spec = normalizeSpec(item.payload.spec);
  const { filename, bytes } = buildProjectZip(spec);
  try {
    const r = await submitCloudRender({
      zip: bytes,
      filename,
      aspectRatio: VIDEO_FORMATS[spec.format].aspect,
      title: spec.title,
      idempotencyKey: `artispreneur:${item.id}:${Date.now()}`,
    });
    const render = { id: r.render_id, status: r.status, updated_at: new Date().toISOString() };
    await mergePayload(sb, user.id, item, { render });
    return NextResponse.json({ render });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Render failed";
    console.error("[render] submit:", msg);
    const status = e instanceof HeygenError && e.status === 402 ? 402 : 502;
    return NextResponse.json(
      { error: status === 402 ? "Your HeyGen account is out of render credits." : `Couldn't start the render: ${msg}` },
      { status },
    );
  }
}

/** GET — current render status (+ a fresh, short-lived video URL when done). */
export async function GET(_req: NextRequest, { params }: Params) {
  const ctx = await deskContext();
  if (ctx instanceof NextResponse) return ctx;
  const { sb, user } = ctx;

  const { data: item, error } = await getOwnedItem(sb, user.id, params.id, params.itemId);
  if (error) return dbError(error, "load the video");
  if (!item || !isVideoPayload(item.payload)) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }
  const saved = item.payload.render;
  if (!saved?.id) return NextResponse.json({ render: null, configured: isHeygenConfigured() });
  if (!isHeygenConfigured()) return NextResponse.json({ render: saved, configured: false });

  try {
    const r = await getCloudRender(saved.id);
    const render = {
      id: saved.id,
      status: r.status,
      error: r.error ?? null,
      updated_at: new Date().toISOString(),
    };
    if (r.status !== saved.status) await mergePayload(sb, user.id, item, { render });
    // video_url is a short-lived signed link, so it's returned, never stored.
    return NextResponse.json({ render: { ...render, video_url: r.video_url ?? null }, configured: true });
  } catch (e) {
    return NextResponse.json({ render: saved, configured: true, error: e instanceof Error ? e.message : "Status check failed" });
  }
}
