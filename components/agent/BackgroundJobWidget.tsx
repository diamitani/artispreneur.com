"use client";

/**
 * background_job: the live card for a job running on the durable agent
 * runtime (LONG_RUN_BACKEND=cloudflare). Polls /api/agent-jobs/:id, shows
 * what the agent is doing, then the finished reply and its files. The same
 * reply is also saved to the conversation by the completion callback, so it
 * survives a reload even if this card isn't open.
 */
import { makeAssistantToolUI } from "@assistant-ui/react";
import { CheckCircle, Download, Prohibit, SpinnerGap, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useRef, useState } from "react";
import Markdown from "./Markdown";

type JobState = "queued" | "running" | "waiting_for_approval" | "succeeded" | "failed" | "cancelled";

interface JobStatus {
  jobId: string;
  state: JobState;
  progress?: number;
  step?: number;
  maxSteps?: number;
  label?: string;
  title?: string;
  error?: string;
  result?: { text: string; files: { file_id: string; file_name: string; download_url: string; format?: string }[] };
}

interface JobArgs { jobId?: string; title?: string; agent?: string }
interface JobOutput { jobId?: string; state?: JobState; status_url?: string }

const TERMINAL: readonly JobState[] = ["succeeded", "failed", "cancelled"];

/** 2 s for the first half minute, then 5 s, then every 10 s. */
export function pollDelayMs(elapsedMs: number): number {
  if (elapsedMs < 30_000) return 2_000;
  if (elapsedMs < 180_000) return 5_000;
  return 10_000;
}

function useJobStatus(jobId: string | undefined) {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [offline, setOffline] = useState(false);
  const started = useRef(Date.now());
  useEffect(() => {
    if (!jobId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      try {
        const res = await fetch(`/api/agent-jobs/${encodeURIComponent(jobId)}`, { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as JobStatus;
          if (stopped) return;
          setStatus(data);
          setOffline(false);
          if (TERMINAL.includes(data.state)) return;
        } else if (!stopped) {
          setOffline(true);
          if (res.status === 404 || res.status === 401) return;
        }
      } catch {
        if (!stopped) setOffline(true);
      }
      if (!stopped) timer = setTimeout(tick, pollDelayMs(Date.now() - started.current));
    };
    void tick();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
  }, [jobId]);
  return { status, offline, setStatus };
}

function BackgroundJobCard({ args, initial }: { args: JobArgs; initial?: JobOutput }) {
  const jobId = args.jobId ?? initial?.jobId;
  const { status, offline, setStatus } = useJobStatus(jobId);
  const [cancelling, setCancelling] = useState(false);
  const state: JobState = status?.state ?? initial?.state ?? "queued";
  const running = !TERMINAL.includes(state);
  const pct = Math.round(Math.max(0.03, Math.min(1, status?.progress ?? 0)) * 100);
  const title = status?.title ?? args.title ?? "Background job";

  const cancel = async () => {
    if (!jobId) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/agent-jobs/${encodeURIComponent(jobId)}`, { method: "DELETE" });
      if (res.ok || res.status === 204) setStatus((s) => ({ ...(s ?? { jobId }), state: "cancelled", label: "Cancelled" }) as JobStatus);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="my-3 w-full max-w-xl overflow-hidden rounded-ap border border-line bg-card shadow-ap" data-testid="background-job">
      <div className="flex items-center gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-ap bg-ink text-white">
          {running ? <SpinnerGap className="size-5 animate-spin" weight="bold" />
            : state === "succeeded" ? <CheckCircle className="size-5" weight="fill" />
            : state === "cancelled" ? <Prohibit className="size-5" weight="bold" />
            : <WarningCircle className="size-5" weight="fill" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-ink">{title}</p>
          <p className="truncate text-xs text-ink-faint">
            {state === "queued" ? "Queued: starting in a moment"
              : state === "running" ? `${status?.label ?? "Working"}${status?.step ? ` · step ${status.step}${status.maxSteps ? ` of up to ${status.maxSteps}` : ""}` : ""}`
              : state === "succeeded" ? "Done"
              : state === "cancelled" ? "Cancelled. Nothing else will run."
              : `Didn't finish${status?.error ? `: ${status.error}` : ""}`}
            {offline && running ? " · reconnecting…" : ""}
          </p>
        </div>
        {running && jobId ? (
          <button
            type="button"
            onClick={cancel}
            disabled={cancelling}
            className="shrink-0 rounded-ap border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-ink hover:text-ink disabled:opacity-50"
          >
            {cancelling ? "Cancelling…" : "Cancel"}
          </button>
        ) : null}
      </div>
      {running ? (
        <div className="h-1 w-full bg-muted" aria-hidden>
          <div className="h-1 bg-brand transition-all duration-700" style={{ width: `${pct}%` }} />
        </div>
      ) : null}
      {state === "succeeded" && status?.result ? (
        <div className="border-t border-line px-4 py-3 text-sm text-ink">
          {status.result.files.length ? (
            <div className="mb-3 flex flex-wrap gap-2">
              {status.result.files.map((f) => (
                <a
                  key={f.file_id}
                  href={f.download_url}
                  className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-deep hover:text-white"
                >
                  <Download className="size-3.5" weight="bold" /> {f.file_name}
                </a>
              ))}
            </div>
          ) : null}
          <Markdown text={status.result.text} />
        </div>
      ) : null}
    </div>
  );
}

export const BackgroundJobToolUI = makeAssistantToolUI<JobArgs, JobOutput>({
  toolName: "background_job",
  render: ({ args, result }) => <BackgroundJobCard args={args ?? {}} initial={result} />,
});
