"use client";

import { makeAssistantToolUI } from "@assistant-ui/react";
import {
  CheckCircle,
  Copy,
  Download,
  FileText,
  FilmStrip,
  LockSimple,
  MagnifyingGlass,
  PuzzlePiece,
  Robot,
  SpinnerGap,
} from "@phosphor-icons/react/dist/ssr";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import VideoPreview from "@/components/desks/VideoPreview";
import type { VideoSpec } from "@/lib/video/hyperframes";

/** Lets desk pages react when the agent saves a deliverable to the Library. */
export const DeskChatContext = createContext<{
  onItemSaved?: (itemId: string) => void;
  onOpenItem?: (itemId: string) => void;
} | null>(null);

/* ------------------------------------------------------------------ */
/* search_directory — subtle SaaS status chip                           */
/* ------------------------------------------------------------------ */

interface DirectoryArgs {
  query?: string;
  category?: string;
  state?: string;
  limit?: number;
}

interface DirectoryResult {
  results?: unknown[];
  result_count?: number;
  note?: string;
}

export const SearchDirectoryToolUI = makeAssistantToolUI<DirectoryArgs, DirectoryResult>({
  toolName: "search_directory",
  render: ({ args, result, status }) => {
    const running = status?.type === "running" || !result;
    const count =
      typeof result?.result_count === "number"
        ? result.result_count
        : Array.isArray(result?.results)
          ? result.results.length
          : null;
    const label = [args?.query, args?.category, args?.state]
      .filter(Boolean)
      .join(" · ");

    return (
      <div className="my-2 flex w-fit max-w-full items-center gap-2 rounded-full border border-line bg-muted px-3 py-1.5 text-xs text-ink-soft">
        {running ? (
          <SpinnerGap className="size-3.5 animate-spin text-brand" weight="bold" />
        ) : (
          <CheckCircle className="size-3.5 text-green-700" weight="fill" />
        )}
        <MagnifyingGlass className="size-3.5" weight="bold" />
        <span className="truncate">
          {running ? (
            <>Searching the directory{label ? <> for “{label}”</> : null}…</>
          ) : (
            <>
              Searched the directory
              {count !== null ? (
                <>
                  {" "}· {count} result{count === 1 ? "" : "s"}
                </>
              ) : null}
            </>
          )}
        </span>
      </div>
    );
  },
});

/* ------------------------------------------------------------------ */
/* create_document — the deliverable card                               */
/* ------------------------------------------------------------------ */

interface DocumentArgs {
  title?: string;
  content?: string;
}

interface DocumentResult {
  error?: string;
  issues?: string[];
  saved?: boolean;
  item_id?: string;
  desk_name?: string;
  document_id?: string;
  title?: string;
  format?: string;
  char_count?: number;
  content?: string;
}

function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return (slug || "document") + ".md";
}

export function DocumentCard({
  title,
  content,
  charCount,
  running,
  itemId,
  deskName,
}: {
  title: string;
  content: string;
  charCount: number;
  running: boolean;
  itemId?: string;
  deskName?: string;
}) {
  const [copied, setCopied] = useState(false);
  const desk = useContext(DeskChatContext);
  const announced = useRef<string | null>(null);
  useEffect(() => {
    if (itemId && announced.current !== itemId) {
      announced.current = itemId;
      desk?.onItemSaved?.(itemId);
    }
  }, [itemId, desk]);

  const download = () => {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = slugify(title);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="my-3 w-full max-w-md overflow-hidden rounded-ap border border-line bg-card shadow-ap">
      <div className="flex items-center gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-ap bg-brand/10 text-brand">
          {running ? (
            <SpinnerGap className="size-5 animate-spin" weight="bold" />
          ) : (
            <FileText className="size-5" weight="duotone" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-ink">{title}</p>
          <p className="text-xs text-ink-faint">
            {running
              ? "Creating your document…"
              : `Markdown document · ${charCount.toLocaleString()} characters`}
          </p>
        </div>
      </div>
      {!running && content && (
        <div className="flex gap-2 border-t border-line bg-muted px-4 py-3">
          <button
            type="button"
            onClick={download}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-ap bg-brand px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-deep"
          >
            <Download className="size-4" weight="bold" />
            Download .md
          </button>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center justify-center gap-2 rounded-ap border border-line bg-card px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-muted"
          >
            <Copy className="size-4" weight="bold" />
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {!running && itemId && (
        <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs">
          <span className="flex items-center gap-1.5 text-ink-soft">
            <CheckCircle className="size-3.5 text-green-700" weight="fill" />
            Saved to {deskName ?? "your team"} as a draft
          </span>
          {desk?.onOpenItem && (
            <button
              type="button"
              onClick={() => desk.onOpenItem?.(itemId)}
              className="font-semibold text-brand transition hover:text-brand-deep"
            >
              Open in Library →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export const CreateDocumentToolUI = makeAssistantToolUI<DocumentArgs, DocumentResult>({
  toolName: "create_document",
  render: ({ args, result, status }) => {
    if (isLocked(result)) return <LockedSkillCard result={result} />;
    if (result?.error) return <div role="alert" className="my-3 rounded-ap border border-red-200 bg-red-50 p-4 text-sm text-red-900"><p className="font-semibold">Document not saved</p><p>{result.error}</p>{result.issues?.map((issue) => <p key={issue}>{issue}</p>)}</div>;
    if (status?.type === "complete" && !result?.content) return <div role="alert" className="my-3 rounded-ap border border-amber-200 p-4 text-sm">The document did not complete. No save was confirmed. Try a shorter factual draft.</div>;
    const running = status?.type === "running" || !result?.content;
    const title = result?.title || args?.title || "Your document";
    const content = result?.content ?? "";
    return (
      <DocumentCard
        title={title}
        content={content}
        charCount={result?.char_count ?? content.length}
        running={running}
        itemId={result?.item_id}
        deskName={result?.desk_name}
      />
    );
  },
});

/* ------------------------------------------------------------------ */
/* create_video — HyperFrames preview card                              */
/* ------------------------------------------------------------------ */

interface VideoResult {
  item_id?: string;
  desk_name?: string;
  seconds?: number;
  spec?: VideoSpec;
}

function VideoCard({ result, running }: { result?: VideoResult; running: boolean }) {
  const desk = useContext(DeskChatContext);
  const announced = useRef<string | null>(null);
  useEffect(() => {
    if (result?.item_id && announced.current !== result.item_id) {
      announced.current = result.item_id;
      desk?.onItemSaved?.(result.item_id);
    }
  }, [result?.item_id, desk]);

  return (
    <div className="my-3 w-full max-w-sm overflow-hidden rounded-ap border border-line bg-card shadow-ap">
      <div className="flex items-center gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-ap bg-brand/10 text-brand">
          {running ? <SpinnerGap className="size-5 animate-spin" weight="bold" /> : <FilmStrip className="size-5" weight="duotone" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-ink">{result?.spec?.title ?? "Your video"}</p>
          <p className="text-xs text-ink-faint">
            {running ? "Composing your video…" : `HyperFrames video · ${result?.seconds ?? "?"}s`}
          </p>
        </div>
      </div>
      {!running && result?.spec && (
        <div className="border-t border-line bg-muted px-4 py-4">
          <VideoPreview spec={result.spec} maxHeight={320} />
        </div>
      )}
      {!running && result?.item_id && (
        <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs">
          <span className="flex items-center gap-1.5 text-ink-soft">
            <CheckCircle className="size-3.5 text-green-700" weight="fill" />
            Saved to {result.desk_name ?? "your team"}
          </span>
          {desk?.onOpenItem && (
            <button
              type="button"
              onClick={() => desk.onOpenItem?.(result.item_id as string)}
              className="font-semibold text-brand transition hover:text-brand-deep"
            >
              Render MP4 →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export const CreateVideoToolUI = makeAssistantToolUI<Record<string, unknown>, VideoResult>({
  toolName: "create_video",
  render: ({ result, status }) =>
    isLocked(result) ? (
      <LockedSkillCard result={result} />
    ) : (
      <VideoCard result={result} running={status?.type === "running" || !result?.spec} />
    ),
});

/* ------------------------------------------------------------------ */
/* Skills: use_skill chip, locked card, sub-agent card                  */
/* ------------------------------------------------------------------ */

interface LockedResult {
  locked: true;
  skill?: string;
  name?: string;
  price?: string;
  unlock_url?: string;
}

function isLocked(r: unknown): r is LockedResult {
  return Boolean(r && typeof r === "object" && (r as { locked?: unknown }).locked === true);
}

function LockedSkillCard({ result }: { result: LockedResult }) {
  return (
    <div className="my-3 flex w-full max-w-md items-center gap-3 rounded-ap border border-amber-200 bg-amber-50 p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-ap bg-amber-100 text-amber-700">
        <LockSimple className="size-5" weight="duotone" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-sm font-bold text-ink">{result.name ?? "This tool"} is locked</p>
        <p className="text-xs text-ink-soft">
          {result.price ? `${result.price} once, or` : ""} every tool with All-Access ($20/month)
        </p>
      </div>
      {result.unlock_url && (
        <a
          href={result.unlock_url}
          className="shrink-0 rounded-ap bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand hover:text-white"
        >
          Unlock
        </a>
      )}
    </div>
  );
}

interface UseSkillResult {
  name?: string;
  access?: string;
  locked?: boolean;
  price?: string;
  unlock_url?: string;
  error?: string;
}

export const UseSkillToolUI = makeAssistantToolUI<{ slug?: string }, UseSkillResult>({
  toolName: "use_skill",
  render: ({ args, result, status }) => {
    if (isLocked(result)) return <LockedSkillCard result={result} />;
    const running = status?.type === "running" || !result;
    const label = result?.name ?? args?.slug ?? "tool";
    return (
      <div className="my-2 flex w-fit max-w-full items-center gap-2 rounded-full border border-line bg-muted px-3 py-1.5 text-xs text-ink-soft">
        {running ? (
          <SpinnerGap className="size-3.5 animate-spin text-brand" weight="bold" />
        ) : (
          <PuzzlePiece className="size-3.5 text-brand" weight="fill" />
        )}
        <span className="truncate">
          {running ? "Loading tool…" : result?.error ? "Tool not found" : <>Using tool: <b className="text-ink">{label}</b></>}
          {result?.access === "preview" && " · free preview"}
        </span>
      </div>
    );
  },
});

interface SubAgentResult {
  desk_id?: string;
  name?: string;
  url?: string;
  based_on?: string;
  error?: string;
}

export const SubAgentToolUI = makeAssistantToolUI<{ name?: string; mission?: string }, SubAgentResult>({
  toolName: "create_sub_agent",
  render: ({ args, result, status }) => {
    if (isLocked(result)) return <LockedSkillCard result={result as LockedResult} />;
    const running = status?.type === "running" || !result;
    return (
      <div className="my-3 w-full max-w-md overflow-hidden rounded-ap border border-line bg-card shadow-ap">
        <div className="flex items-center gap-3 p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-ap bg-ink text-white">
            {running ? <SpinnerGap className="size-5 animate-spin" weight="bold" /> : <Robot className="size-5" weight="duotone" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold text-ink">{result?.name ?? args?.name ?? "New sub-agent"}</p>
            <p className="truncate text-xs text-ink-faint">
              {running ? "Creating your sub-agent…" : result?.error ?? `Sub-agent team · based on ${result?.based_on ?? "Manager"}`}
            </p>
          </div>
          {result?.url && (
            <a
              href={result.url}
              className="shrink-0 rounded-ap bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-deep hover:text-white"
            >
              Open
            </a>
          )}
        </div>
        {args?.mission && <p className="border-t border-line px-4 py-2.5 text-xs text-ink-soft">{args.mission}</p>}
      </div>
    );
  },
});

/* Read/creation receipts come from tool results, never from model prose. */
interface ResearchResult {
  ok?: boolean; created?: boolean; error?: string; note?: string;
  results?: unknown[]; text?: string | null; name?: string; format?: string; download_url?: string; provider_label?: string;
}
function researchReceipt(toolName: string, label: string) {
  return makeAssistantToolUI<Record<string, unknown>, ResearchResult>({
    toolName,
    render: ({ result, status }) => {
      const running = status?.type === "running" || !result;
      const failed = result?.ok === false || result?.created === false || Boolean(result?.error);
      const link = result?.created && /^\/api\/artifacts\/[a-f0-9-]+$/i.test(result.download_url ?? "") ? result.download_url : null;
      const detail = running ? "Working..." : failed ? result?.error ?? result?.note ?? "Not completed" : result?.results ? `${result.results.length} search results${result.provider_label ? ` via ${result.provider_label}` : ""}` : result?.created ? `${result.format?.toUpperCase()} review draft saved` : result?.text ? "Source text read" : "No readable text returned";
      return <div className="my-3 w-full max-w-lg rounded-ap border border-line bg-card p-4 text-sm shadow-ap">
        <div className="flex items-center gap-2 font-semibold text-ink">{running ? <SpinnerGap className="size-4 animate-spin" /> : <FileText className="size-4" />} {label}</div>
        <p className="mt-1 text-xs text-ink-soft">{detail}</p>
        {link && <a href={link} className="mt-3 inline-flex rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white">Download {result?.format?.toUpperCase()} draft</a>}
      </div>;
    },
  });
}
export const WebSearchToolUI = researchReceipt("web_search", "Public web search");
export const WebReadToolUI = researchReceipt("fetch_web_page", "Read public source");
export const DocumentReadToolUI = researchReceipt("read_uploaded_document", "Read your document");
export const ArtworkToolUI = researchReceipt("create_visual_artwork", "Vector artwork");
export const SourceBuildToolUI = researchReceipt("build_website_or_code", "Website / code source");


/** The EPK build is a designed deliverable, not an invisible tool result. */
export const BuildEpkToolUI = makeAssistantToolUI<
  { artistName?: string },
  { saved?: boolean; locked?: boolean; artist?: string; live_preview_url?: string; press_pdf?: { download_url?: string }; epk_id?: string }
>({
  toolName: "build_complete_epk",
  render: ({ args, result, status }) => {
    const running = status?.type === "running" || !result;
    const previewUrl = result?.epk_id ? `/app/epk?epk=${encodeURIComponent(result.epk_id)}` : result?.live_preview_url;
    const pdfUrl = result?.epk_id ? `/api/epk/packages/${encodeURIComponent(result.epk_id)}/pdf?view=general` : result?.press_pdf?.download_url;
    return <section className="my-3 rounded-xl border border-line bg-white p-4 text-sm" aria-label="EPK build result">
      <p className="font-semibold">{running ? `Building ${args?.artistName || "your"} EPK...` : result.saved ? `${result.artist || "Your"} EPK saved` : result.locked ? "EPK access required" : "EPK was not saved"}</p>
      {result?.saved && <><p className="mt-1 text-ink-soft">Designed press kit. Review the draft before sharing.</p><div className="mt-3 flex flex-wrap gap-3">
        {previewUrl?.startsWith("/app/epk") && <a className="font-semibold underline" href={previewUrl}>Open designed EPK</a>}
        {pdfUrl?.startsWith("/api/epk/packages/") && <a className="font-semibold underline" href={pdfUrl}>Download PDF</a>}
      </div><p className="mt-2 text-xs text-ink-soft">Saved to your account. Find it any time under Profile &gt; EPKs in the left menu.</p></>}
    </section>;
  },
});
