"use client";

import { makeAssistantToolUI } from "@assistant-ui/react";
import {
  CheckCircle,
  Copy,
  Download,
  FileText,
  FilmStrip,
  MagnifyingGlass,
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

function DocumentCard({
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
            Saved to {deskName ?? "your desk"} as a draft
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
            Saved to {result.desk_name ?? "your desk"}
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
  render: ({ result, status }) => (
    <VideoCard result={result} running={status?.type === "running" || !result?.spec} />
  ),
});
