import { NextRequest, NextResponse } from "next/server";
import { dbError, deskContext } from "@/lib/desks/server";
import { getOwnedItem, mergePayload } from "@/lib/desks/items";
import { VIDEO_FORMATS, isVideoPayload, normalizeSpec } from "@/lib/video/hyperframes";
import { buildProjectZip } from "@/lib/video/project";
import { HeygenError, getCloudRender, isHeygenConfigured, submitCloudRender } from "@/lib/video/heygen";
import { enqueueRender, getRenderJob, isQueueConfigured, signedVideoUrl } from "@/lib/video/queue";
import { checkEndpointRateLimit } from "@/lib/rate-limit";

type Params = { params: { id: string; itemId: string } };

const NOT_CONFIGURED = {
  error:
    "Cloud rendering isn't set up yet. Download the project and run `npm run render` on your computer (free, needs Node.js 22+ and FFmpeg).",
  setup: "HEYGEN_API_KEY",
};

interface RenderRecord {
  id: string;
  status: string;
  updated_at: string;
  engine?: "heygen" | "open";
  error?: string | null;
}

/** POST — start a cloud render: HeyGen when a key is set, else the free open render queue. */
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

  const spec = normalizeSpec(item.payload.spec);
  const { filename, bytes } = buildProjectZip(spec);

  if (isHeygenConfigured()) {
    try {
      const r = await submitCloudRender({
        zip: bytes,
        filename,
        aspectRatio: VIDEO_FORMATS[spec.format].aspect,
        title: spec.title,
        idempotencyKey: `artispreneur:${item.id}:${Date.now()}`,
      });
      const render: RenderRecord = { id: r.render_id, status: r.status, updated_at: new Date().toISOString(), engine: "heygen" };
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

  if (isQueueConfigured()) {
    try {
      const job = await enqueueRender({
        jobId: crypto.randomUUID(),
        userId: user.id,
        deskId: params.id,
        itemId: params.itemId,
        title: spec.title,
        zip: bytes,
      });
      const render: RenderRecord = { id: job.id, status: "processing", updated_at: job.updated_at, engine: "open" };
      await mergePayload(sb, user.id, item, { render });
      return NextResponse.json({ render });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Render failed";
      console.error("[render] queue:", msg);
      return NextResponse.json({ error: `Couldn't start the render: ${msg}` }, { status: 502 });
    }
  }

  return NextResponse.json(NOT_CONFIGURED, { status: 503 });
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
  const saved = item.payload.render as RenderRecord | undefined;
  const configured = isHeygenConfigured() || isQueueConfigured();
  if (!saved?.id) return NextResponse.json({ render: null, configured });

  if (saved.engine === "open" || (!isHeygenConfigured() && isQueueConfigured())) {
    const job = await getRenderJob(saved.id);
    if (!job) return NextResponse.json({ render: saved, configured });
    const render: RenderRecord = {
      id: saved.id,
      status: job.status === "completed" ? "completed" : job.status === "failed" ? "failed" : "processing",
      error: job.error ?? null,
      updated_at: job.updated_at,
      engine: "open",
    };
    if (render.status !== saved.status || render.error !== saved.error) {
      await mergePayload(sb, user.id, item, { render });
    }
    // video_url is a short-lived signed link, so it's returned, never stored.
    const video_url = render.status === "completed" ? await signedVideoUrl(saved.id) : null;
    return NextResponse.json({ render: { ...render, video_url }, configured: true });
  }

  if (!isHeygenConfigured()) return NextResponse.json({ render: saved, configured: false });

  try {
    const r = await getCloudRender(saved.id);
    const render: RenderRecord = {
      id: saved.id,
      status: r.status,
      error: r.error ?? null,
      updated_at: new Date().toISOString(),
      engine: "heygen",
    };
    if (r.status !== saved.status) await mergePayload(sb, user.id, item, { render });
    // video_url is a short-lived signed link, so it's returned, never stored.
    return NextResponse.json({ render: { ...render, video_url: r.video_url ?? null }, configured: true });
  } catch (e) {
    return NextResponse.json({ render: saved, configured: true, error: e instanceof Error ? e.message : "Status check failed" });
  }
}
