"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChatsCircle,
  Check,
  Copy,
  DownloadSimple,
  MagicWand,
  ThumbsDown,
  ThumbsUp,
  Trash,
  X,
} from "@phosphor-icons/react";
import Markdown from "@/components/agent/Markdown";
import {
  ITEM_STATUSES,
  ITEM_TYPES,
  ITEM_TYPE_IDS,
  STATUS_LABELS,
  type DeskItem,
  type ItemStatus,
  type ItemType,
} from "@/lib/desks/config";
import { cn } from "@/lib/utils";
import { deskFetch, downloadMarkdown, timeAgo } from "./ui";
import { isVideoPayload } from "@/lib/video/hyperframes";
import ExportMenu from "./ExportMenu";
import VideoPanel from "./VideoPanel";

interface Props {
  item: DeskItem;
  deskId: string;
  accent: string;
  onClose: () => void;
  onSaved: (item: DeskItem) => void;
  onDeleted: (id: string) => void;
  onRefine: (prompt: string) => void;
  onOpenConversation: (conversationId: string) => void;
}

export default function ItemEditor({
  item,
  deskId,
  accent,
  onClose,
  onSaved,
  onDeleted,
  onRefine,
  onOpenConversation,
}: Props) {
  const [title, setTitle] = useState(item.title);
  const [body, setBody] = useState(item.body);
  const [type, setType] = useState<ItemType>(item.type);
  const [status, setStatus] = useState<ItemStatus>(item.status);
  const [tab, setTab] = useState<"write" | "preview">(
    item.body || item.type === "video" ? "preview" : "write",
  );
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const dirty = title !== item.title || body !== item.body || type !== item.type || status !== item.status;

  const save = async (patch?: Partial<Pick<DeskItem, "status">>) => {
    const next = { title: title.trim() || "Untitled", body, type, status, ...patch };
    setSaving(true);
    setErr(null);
    try {
      const { updated_at } = await deskFetch<{ updated_at: string }>(`/api/desks/${deskId}/items/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify(next),
      });
      onSaved({ ...item, ...next, updated_at });
      setSavedAt(updated_at);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const saveRef = useRef(save);
  saveRef.current = save;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirtyRef.current) void saveRef.current();
      } else if (e.key === "Escape") {
        attemptClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const attemptClose = () => {
    if (dirtyRef.current && !window.confirm("Discard unsaved changes?")) return;
    onClose();
  };

  const setStatusAndSave = (s: ItemStatus) => {
    setStatus(s);
    void save({ status: s });
  };

  const remove = async () => {
    if (!window.confirm(`Delete “${item.title}”? This can't be undone.`)) return;
    try {
      await deskFetch(`/api/desks/${deskId}/items/${item.id}`, { method: "DELETE" });
      onDeleted(item.id);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't delete");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const refine = () => {
    const label = ITEM_TYPES[type] ?? "document";
    onRefine(
      `Improve my ${label.toLowerCase()} “${title}”. Ask me what I want changed if it isn't obvious, then save the improved version as a new document.\n\n---\n\n${body.slice(0, 12000)}`,
    );
  };

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end">
      <div className="animate-fade-in absolute inset-0 bg-ink/40 backdrop-blur-[1px]" onClick={attemptClose} aria-hidden />
      <aside
        role="dialog"
        aria-label={`Edit ${item.title}`}
        className="relative flex h-full w-full max-w-2xl flex-col border-l border-line bg-card shadow-[0_0_60px_-10px_rgb(13_13_18/0.35)] [animation:ap-fade-in_.2s_ease-out]"
      >
        <span className="h-1 w-full shrink-0" style={{ background: accent }} aria-hidden />
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-line px-5 py-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ItemType)}
            className="rounded-md border border-line bg-bg px-2 py-1.5 text-xs font-semibold text-ink outline-none focus:border-brand/60"
            aria-label="Output type"
          >
            {ITEM_TYPE_IDS.map((t) => (
              <option key={t} value={t}>
                {ITEM_TYPES[t]}
              </option>
            ))}
          </select>
          <div className="flex rounded-md border border-line bg-muted p-0.5 text-xs font-semibold">
            {ITEM_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusAndSave(s)}
                className={cn(
                  "whitespace-nowrap rounded px-2 py-1 transition sm:px-2.5",
                  status === s ? "bg-card text-ink shadow-sm" : "text-ink-soft hover:text-ink",
                )}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={attemptClose}
            className="ml-auto rounded-lg p-1.5 text-ink-faint transition hover:bg-muted hover:text-ink"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Title + meta */}
        <div className="px-5 pt-5">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            placeholder="Untitled"
            className="w-full bg-transparent font-display text-2xl font-bold tracking-tight text-ink outline-none placeholder:text-ink-faint"
          />
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-faint">
            <span>{item.source === "agent" ? "Made by the desk agent" : "Written by you"}</span>
            <span>Updated {timeAgo(savedAt ?? item.updated_at)}</span>
            {item.conversation_id && (
              <button
                type="button"
                onClick={() => onOpenConversation(item.conversation_id as string)}
                className="inline-flex items-center gap-1 font-semibold text-brand hover:text-brand-deep"
              >
                <ChatsCircle className="h-3.5 w-3.5" aria-hidden /> Open source chat
              </button>
            )}
          </div>
        </div>

        {/* Write / Preview */}
        <div className="mt-4 flex gap-4 border-b border-line px-5 text-sm font-semibold">
          {(["write", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "-mb-px border-b-2 pb-2 capitalize transition",
                tab === t ? "border-ink text-ink" : "border-transparent text-ink-faint hover:text-ink",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {tab === "preview" && isVideoPayload(item.payload) && (
            <VideoPanel deskId={deskId} itemId={item.id} spec={item.payload.spec} />
          )}
          {tab === "write" ? (
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write in Markdown: # headings, **bold**, - lists…"
              className="h-full min-h-[320px] w-full resize-none bg-transparent px-5 py-4 font-mono text-[13px] leading-relaxed text-ink outline-none"
            />
          ) : (
            <div className="px-5 py-4">
              {body.trim() ? (
                <Markdown text={body} />
              ) : (
                <p className="text-sm text-ink-faint">Nothing to preview yet.</p>
              )}
            </div>
          )}
        </div>

        {/* Feedback */}
        <ItemFeedback deskId={deskId} item={item} />

        {/* Footer */}
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-muted/60 px-5 py-3">
          <button
            type="button"
            onClick={() => save()}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-40"
          >
            {saving ? "Saving…" : dirty ? "Save" : (
              <>
                <Check className="h-4 w-4" weight="bold" aria-hidden /> Saved
              </>
            )}
          </button>
          <IconAction onClick={copy} label={copied ? "Copied" : "Copy"} icon={<Copy className="h-4 w-4" />} />
          <IconAction
            onClick={() => downloadMarkdown(title, body)}
            label=".md"
            icon={<DownloadSimple className="h-4 w-4" />}
          />
          <span title={dirty ? "Save first to export" : undefined}>
            <ExportMenu deskId={deskId} itemId={item.id} title={title} body={body} disabled={dirty || !body.trim()} />
          </span>
          <IconAction onClick={refine} label="Refine with agent" icon={<MagicWand className="h-4 w-4" />} disabled={!body.trim()} />
          <button
            type="button"
            onClick={remove}
            className="ml-auto rounded-ap p-2 text-ink-faint transition hover:bg-red-50 hover:text-red-600"
            title="Delete"
            aria-label="Delete"
          >
            <Trash className="h-4 w-4" />
          </button>
          {err && <p className="w-full text-xs text-red-600">{err}</p>}
        </div>
      </aside>
    </div>
  );
}

function IconAction({
  onClick,
  label,
  icon,
  disabled,
}: {
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-ap border border-line bg-card px-3 py-2 text-sm font-medium text-ink transition hover:border-ink/25 disabled:opacity-40"
    >
      {icon}
      {label}
    </button>
  );
}

function ItemFeedback({ deskId, item }: { deskId: string; item: DeskItem }) {
  const [rating, setRating] = useState<1 | -1 | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  const send = async (r: 1 | -1, withNote?: string) => {
    try {
      await deskFetch("/api/desks/feedback", {
        method: "POST",
        body: JSON.stringify({
          desk_id: deskId,
          item_id: item.id,
          conversation_id: item.conversation_id,
          rating: r,
          note: withNote || undefined,
          excerpt: `${item.title}\n\n${item.body}`.slice(0, 500),
        }),
      });
      setSent(true);
    } catch {
      /* feedback is best-effort */
    }
  };

  if (item.source !== "agent") return null;
  if (sent) {
    return (
      <p className="border-t border-line px-5 py-2.5 text-xs text-ink-soft">
        Thanks. Your rating helps the {rating === 1 ? "agent keep doing this" : "agent improve"}.
      </p>
    );
  }
  return (
    <div className="border-t border-line px-5 py-2.5">
      <div className="flex items-center gap-2 text-xs text-ink-soft">
        <span>Was this output useful?</span>
        <button
          type="button"
          onClick={() => {
            setRating(1);
            void send(1);
          }}
          className="rounded-md p-1.5 transition hover:bg-muted hover:text-ink"
          aria-label="Useful"
        >
          <ThumbsUp className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setRating(-1)}
          className={cn("rounded-md p-1.5 transition hover:bg-muted hover:text-ink", rating === -1 && "bg-brand/10 text-brand")}
          aria-label="Not useful"
        >
          <ThumbsDown className="h-4 w-4" />
        </button>
      </div>
      {rating === -1 && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send(-1, note);
          }}
        >
          <input
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
            placeholder="What was wrong? (e.g. made up a stat, too long, wrong tone)"
            className="flex-1 rounded-md border border-line bg-bg px-2.5 py-1.5 text-xs outline-none focus:border-brand/60"
          />
          <button type="submit" className="rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white">
            Send
          </button>
        </form>
      )}
    </div>
  );
}
