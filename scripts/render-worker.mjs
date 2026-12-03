/**
 * Open video render worker (GitHub Actions, free).
 *
 * Claims queued render jobs from the private Supabase Storage bucket
 * "video-renders" (jobs/<id>.json + jobs/<id>.zip), renders each project with
 * the open-source hyperframes CLI, uploads jobs/<id>.mp4 and marks the job
 * completed (or failed). No paid render API involved.
 *
 * Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const BUCKET = "video-renders";
const MAX_JOBS_PER_RUN = 2;
const RENDER_TIMEOUT_MS = 12 * 60 * 1000;
const CLI = "hyperframes@0.10.10";

const base = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!base || !key) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  process.exit(1);
}
const auth = { apikey: key, Authorization: `Bearer ${key}` };

async function listJobs() {
  const r = await fetch(`${base}/storage/v1/object/list/${BUCKET}`, {
    method: "POST",
    headers: { ...auth, "content-type": "application/json" },
    body: JSON.stringify({ prefix: "jobs/", limit: 200, offset: 0, sortBy: { column: "created_at", order: "asc" } }),
  });
  if (!r.ok) throw new Error(`list failed (${r.status}): ${(await r.text()).slice(0, 200)}`);
  return (await r.json()).filter((o) => o.name.endsWith(".json")).map((o) => o.name);
}

async function download(path) {
  const r = await fetch(`${base}/storage/v1/object/authenticated/${BUCKET}/${path}`, { headers: auth });
  if (!r.ok) throw new Error(`download ${path} failed (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}

async function upload(path, bytes, contentType) {
  const r = await fetch(`${base}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...auth, "content-type": contentType, "x-upsert": "true" },
    body: bytes,
  });
  if (!r.ok) throw new Error(`upload ${path} failed (${r.status}): ${(await r.text()).slice(0, 200)}`);
}

async function setJob(job) {
  job.updated_at = new Date().toISOString();
  await upload(`jobs/${job.id}.json`, new TextEncoder().encode(JSON.stringify(job)), "application/json");
}

async function renderJob(job) {
  const dir = `/tmp/render-${job.id}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/project.zip`, await download(`jobs/${job.id}.zip`));
  execFileSync("unzip", ["-q", "project.zip"], { cwd: dir });
  execFileSync("npx", ["--yes", CLI, "render", ".", "-o", "out.mp4"], {
    cwd: dir,
    timeout: RENDER_TIMEOUT_MS,
    stdio: "inherit",
    env: { ...process.env, CI: "1" },
  });
  await upload(`jobs/${job.id}.mp4`, readFileSync(`${dir}/out.mp4`), "video/mp4");
  rmSync(dir, { recursive: true, force: true });
}

const names = await listJobs();
let claimed = 0;
for (const name of names) {
  if (claimed >= MAX_JOBS_PER_RUN) break;
  let job;
  try {
    job = JSON.parse(new TextDecoder().decode(await download(`jobs/${name}`)));
  } catch (e) {
    console.error(`skipping unreadable job file ${name}: ${e.message}`);
    continue;
  }
  if (job.status !== "queued") continue;
  claimed += 1;
  job.status = "rendering";
  job.error = null;
  await setJob(job);
  console.log(`rendering job ${job.id} (${job.title})`);
  try {
    await renderJob(job);
    job.status = "completed";
    await setJob(job);
    console.log(`job ${job.id} completed`);
  } catch (e) {
    job.status = "failed";
    job.error = String(e.message ?? e).slice(0, 500);
    await setJob(job);
    console.error(`job ${job.id} failed: ${job.error}`);
  }
}
console.log(`done: ${claimed} job(s) claimed`);
