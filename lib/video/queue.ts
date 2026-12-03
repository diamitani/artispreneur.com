/**
 * Open render queue (server-only): free MP4 rendering for HyperFrames projects.
 *
 * Instead of HeyGen cloud (paid key), the project zip is stored in a private
 * Supabase Storage bucket and rendered by a GitHub Actions worker in this repo
 * (.github/workflows/render-video.yml) with the open-source hyperframes CLI
 * (Apache-2.0). Job state is a small JSON object next to the zip in the same
 * bucket, so no database migration is needed.
 *
 * Flow: POST render route -> upload zip + job JSON (status "queued") -> the
 * Actions worker claims it, renders, uploads the MP4, marks the job
 * "completed" -> GET render route reads the JSON and returns a short-lived
 * signed URL for the MP4.
 */
import "server-only";

export const RENDER_BUCKET = "video-renders";
const SIGN_TTL_SECONDS = 3600;

export type QueueJobStatus = "queued" | "rendering" | "completed" | "failed";

export interface RenderJob {
  id: string;
  status: QueueJobStatus;
  user_id: string;
  desk_id: string;
  item_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  error?: string | null;
}

function config(): { url: string; key: string } | null {
  const url = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
  // The Storage API rejects the v2 service JWT some projects carry in
  // SUPABASE_SERVICE_ROLE_KEY, so an sb_secret_-style key can be set
  // specifically for storage; falls back to the service role key.
  const key = process.env.SUPABASE_STORAGE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return url && key ? { url, key } : null;
}

/** True when the open render queue can be used (storage credentials present). */
export function isQueueConfigured(): boolean {
  return config() !== null;
}

function headers(key: string, extra: Record<string, string> = {}): Record<string, string> {
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

async function putObject(cfg: { url: string; key: string }, path: string, body: Uint8Array, contentType: string): Promise<void> {
  const r = await fetch(`${cfg.url}/storage/v1/object/${RENDER_BUCKET}/${path}`, {
    method: "POST",
    headers: headers(cfg.key, { "content-type": contentType, "x-upsert": "true" }),
    body: body as unknown as BodyInit,
  });
  if (!r.ok) throw new Error(`storage upload failed (${r.status}): ${(await r.text()).slice(0, 200)}`);
}

async function getObject(cfg: { url: string; key: string }, path: string): Promise<Uint8Array | null> {
  const r = await fetch(`${cfg.url}/storage/v1/object/authenticated/${RENDER_BUCKET}/${path}`, {
    headers: headers(cfg.key),
    cache: "no-store",
  });
  if (r.status === 404 || r.status === 400) return null;
  if (!r.ok) throw new Error(`storage read failed (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}

/** Store the project zip + queued job JSON, then nudge the render worker. */
export async function enqueueRender(args: {
  jobId: string;
  userId: string;
  deskId: string;
  itemId: string;
  title: string;
  zip: Uint8Array;
}): Promise<RenderJob> {
  const cfg = config();
  if (!cfg) throw new Error("render queue is not configured");
  const now = new Date().toISOString();
  const job: RenderJob = {
    id: args.jobId,
    status: "queued",
    user_id: args.userId,
    desk_id: args.deskId,
    item_id: args.itemId,
    title: args.title,
    created_at: now,
    updated_at: now,
  };
  await putObject(cfg, `jobs/${job.id}.zip`, args.zip, "application/zip");
  await putObject(cfg, `jobs/${job.id}.json`, new TextEncoder().encode(JSON.stringify(job)), "application/json");
  void dispatchRenderWorker();
  return job;
}

/** Current job state, or null when the job does not exist. Never throws. */
export async function getRenderJob(jobId: string): Promise<RenderJob | null> {
  const cfg = config();
  if (!cfg) return null;
  try {
    const bytes = await getObject(cfg, `jobs/${jobId}.json`);
    if (!bytes) return null;
    return JSON.parse(new TextDecoder().decode(bytes)) as RenderJob;
  } catch {
    return null;
  }
}

/** Short-lived signed URL for a finished MP4. Null when the MP4 is missing. */
export async function signedVideoUrl(jobId: string): Promise<string | null> {
  const cfg = config();
  if (!cfg) return null;
  const r = await fetch(`${cfg.url}/storage/v1/object/sign/${RENDER_BUCKET}/jobs/${jobId}.mp4`, {
    method: "POST",
    headers: headers(cfg.key, { "content-type": "application/json" }),
    body: JSON.stringify({ expiresIn: SIGN_TTL_SECONDS }),
  });
  if (!r.ok) return null;
  const data = (await r.json()) as { signedURL?: string };
  return data.signedURL ? `${cfg.url}/storage/v1${data.signedURL}` : null;
}

/**
 * Best-effort instant nudge for the render worker (the cron sweep is the
 * backstop). Needs RENDER_GH_TOKEN: a token with actions:write on the repo.
 * Never throws; a failed nudge just means the job waits for the cron.
 */
async function dispatchRenderWorker(): Promise<void> {
  const token = process.env.RENDER_GH_TOKEN?.trim();
  if (!token) return;
  try {
    await fetch("https://api.github.com/repos/diamitani/artispreneur.com/actions/workflows/render-video.yml/dispatches", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "content-type": "application/json",
      },
      body: JSON.stringify({ ref: "main" }),
    });
  } catch {
    // cron sweep picks the job up
  }
}
