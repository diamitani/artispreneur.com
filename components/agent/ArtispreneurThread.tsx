"use client";

import {
  ActionBarPrimitive,
  AttachmentPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAuiState,
  useAui,
} from "@assistant-ui/react";
import Image from "next/image";
import type { FC, ReactNode } from "react";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowsClockwise,
  Copy,
  FileText,
  ImageSquare,
  Paperclip,
  CaretDown,
  CaretUp,
  ClockCounterClockwise,
  Sparkle,
  Square,
  X,
  ThumbsDown,
  ThumbsUp,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { EMPTY_REPLY_NOTICE } from "@/lib/agent/empty-reply";
import Markdown from "./Markdown";
import AssistantText from "./AssistantText";
import { ThinkingLoader } from "@/components/planes/ThinkingLoader";

/* ------------------------------------------------------------------ */
/*  Icons: one family (Phosphor) across the whole console               */
/* ------------------------------------------------------------------ */

const SendIcon: FC<{ className?: string }> = ({ className }) => (
  <ArrowUp className={className} aria-hidden weight="bold" />
);

const CopyIcon: FC<{ className?: string }> = ({ className }) => (
  <Copy className={className} aria-hidden />
);

const ReloadIcon: FC<{ className?: string }> = ({ className }) => (
  <ArrowsClockwise className={className} aria-hidden />
);

const StopIcon: FC<{ className?: string }> = ({ className }) => (
  <Square weight="fill" className={className} aria-hidden />
);

const ArrowDownIcon: FC<{ className?: string }> = ({ className }) => (
  <ArrowDown className={className} aria-hidden />
);

/* ------------------------------------------------------------------ */
/*  Suggestion prompts for the empty state                             */
/* ------------------------------------------------------------------ */

export interface ThreadStarter {
  title: string;
  prompt: string;
  category?: string;
}

/** Optional overrides so desks can brand the thread. */
export interface ThreadOptions {
  emptyTitle?: string;
  emptySubtitle?: string;
  emptyIcon?: ReactNode;
  starters?: ThreadStarter[];
  placeholder?: string;
  /** Narrow side-panel layout (desk chat). */
  compact?: boolean;
  /** Show 👍/👎 on answers (needs a feedback adapter on the runtime). */
  showFeedback?: boolean;
  /** Shown under the composer (e.g. the daily message allowance). */
  composerNote?: ReactNode;
  /** Rendered in the composer row between the paperclip and the input (e.g. the + skill picker). */
  composerAddons?: ReactNode;
  /** Recent saved chats listed on the empty state (mobile has no sidebar). */
  recentChats?: { id: string; title: string }[];
  /** Opens a saved chat from the empty state list. */
  onOpenChat?: (id: string) => void;
}

const STARTERS: ThreadStarter[] = [
  // ── Business ──────────────────────────────────────────────────────
  {
    title: "Business Foundations",
    prompt: "Set up your artist business foundation: register your entity (LLC/EIN), open a business bank account, and establish basic financial controls. Answer: Are you an LLC or sole proprietorship? Do you have an EIN? What's your monthly revenue?"
  },
  {
    title: "Financial Planning",
    prompt: "Create a financial snapshot: income sources, expenses, savings goals, and a simple budget. List your main income streams (streaming, merch, gigs, sync) and major costs."
  },
  // ── Release / PR ──────────────────────────────────────────────────
  {
    title: "Release Roadmap",
    prompt: "Plan your next release: choose the release type (single, album, EP), set a timeline (4 weeks?), define the focus track, and outline the drop-week checklist. Ask: What's the release date and genre?"
  },
  {
    title: "Press & Publicity",
    prompt: "Prepare a press kit for your release: decide which audiences (labels, bookers, press) you want to target, and draft a one-page press release. Ask: Who are your target outlets and what story do you want to tell?"
  },
  // ── Promotion / Booking ───────────────────────────────────────────
  {
    title: "Booking & Tours",
    prompt: "Identify your next touring or booking priorities: which venues, festivals, or collaborators are top-of-mind? Get their sizes, locations, and what they need from you. Ask: Where are you targeting for shows?"
  },
  {
    title: "Collaboration & Partnerships",
    prompt: "Map out upcoming collaborations, remix projects, or cross-promotions. List potential partners, their roles, and what you can contribute. Ask: Who are you working with soon?"
  },
  // ── Content / Creation ────────────────────────────────────────────
  {
    title: "Creative Direction",
    prompt: "Define your artistic direction for the period ahead: new musical styles, thematic focus, visual identity, or brand evolution. Ask: What's your creative vision for the next quarter?"
  },
  // ── General / Identity ────────────────────────────────────────────
  {
    title: "Identity & Storytelling",
    prompt: "Tell us about your background, influences, and personal narrative. What inspired you? What sets your art apart? Ask: What's your core story or inspiration?"
  },
];

/* ------------------------------------------------------------------ */
/*  Attachments — chips in the composer and on sent messages           */
/* ------------------------------------------------------------------ */

const AttachmentChip: FC<{ removable?: boolean }> = ({ removable }) => {
  const kind = useAuiState((s) => s.attachment.type);
  const status = useAuiState((s) => s.attachment.status);
  const error = status.type === "incomplete" ? status.message ?? "Upload failed" : null;
  const uploading = status.type === "running";
  return (
    <div className="flex max-w-[240px] flex-col gap-0.5">
      <AttachmentPrimitive.Root
        className={cn(
          "flex items-center gap-1.5 rounded-xl border bg-muted px-2.5 py-1.5 text-xs text-ink",
          error ? "border-red-400/70" : "border-line",
        )}
        title={error ?? undefined}
      >
        {kind === "image" ? <ImageSquare className="h-4 w-4 shrink-0" aria-hidden /> : <FileText className="h-4 w-4 shrink-0" aria-hidden />}
        <span className="truncate"><AttachmentPrimitive.Name /></span>
        {uploading ? <span className="shrink-0 text-ink-faint">uploading…</span> : null}
        {error ? <span className="shrink-0 text-red-500">failed</span> : null}
        {removable ? (
          <AttachmentPrimitive.Remove aria-label="Remove attachment" className="ml-0.5 shrink-0 rounded p-0.5 text-ink-faint hover:text-ink">
            <X className="h-3.5 w-3.5" aria-hidden />
          </AttachmentPrimitive.Remove>
        ) : null}
      </AttachmentPrimitive.Root>
      {error ? <p className="px-1 text-[11px] leading-snug text-red-500">{error}</p> : null}
    </div>
  );
};

const ComposerAttachmentChip: FC = () => <AttachmentChip removable />;
const MessageAttachmentChip: FC = () => <AttachmentChip />;

/* ------------------------------------------------------------------ */
/*  Composer — the hero input, Perplexity-style                        */
/* ------------------------------------------------------------------ */

/** Keep the native file input mounted for keyboard and assistive tooling. */
const PersistentAttachmentInput: FC = () => {
  const aui = useAui();
  const disabled = useAuiState(s => !s.composer.isEditing);
  const accept = useAuiState(s => s.composer.attachmentAccept);
  return <label className="relative flex h-10 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint transition hover:text-brand focus-within:ring-2 focus-within:ring-brand">
    <Paperclip className="h-5 w-5" aria-hidden />
    <input type="file" multiple accept={accept === "*" ? undefined : accept} disabled={disabled}
      aria-label="Attach a file (image, PDF, Word, CSV or text)"
      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      onChange={async e => {
        const files = Array.from(e.currentTarget.files ?? []);
        e.currentTarget.value = "";
        await Promise.all(files.map(file => aui.composer.addAttachment(file).catch(() => {})));
      }} />
  </label>;
};

const Composer: FC<{ hero?: boolean; placeholder?: string; addons?: ReactNode }> = ({ hero, placeholder, addons }) => (
  <ComposerPrimitive.AttachmentDropzone className="rounded-[28px] data-[dragging=true]:ring-2 data-[dragging=true]:ring-brand/50">
  <ComposerPrimitive.Root
    className={cn(
      "flex flex-wrap items-end gap-2 bg-elevated transition",
      hero
        ? "rounded-[28px] border border-line p-3 pl-5 shadow-ap"
        : "rounded-3xl border border-line p-2 pl-4 shadow-ap",
      "focus-within:border-brand/60 focus-within:shadow-ap",
    )}
  >
    <div className="flex w-full flex-wrap gap-1.5 empty:hidden">
      <ComposerPrimitive.Attachments components={{ Attachment: ComposerAttachmentChip }} />
    </div>
    <PersistentAttachmentInput />
    {addons}
    <ComposerPrimitive.Input
      addAttachmentOnPaste
      autoFocus
      placeholder={placeholder ?? "Ask anything…"}
      rows={1}
      className={cn(
        "flex-1 resize-none bg-transparent text-ink placeholder:text-ink-faint focus:outline-none",
        hero
          ? "max-h-48 min-h-[56px] py-3 text-base"
          : "max-h-40 min-h-[44px] px-1 py-2.5 text-[15px]",
      )}
    />
    <ThreadPrimitive.If running={false}>
      <ComposerPrimitive.Send
        aria-label="Send message"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-deep disabled:opacity-30"
      >
        <SendIcon className="h-5 w-5" />
      </ComposerPrimitive.Send>
    </ThreadPrimitive.If>
    <ThreadPrimitive.If running>
      <ComposerPrimitive.Cancel
        aria-label="Stop generating"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-ink transition hover:bg-line"
      >
        <StopIcon className="h-4 w-4" />
      </ComposerPrimitive.Cancel>
    </ThreadPrimitive.If>
  </ComposerPrimitive.Root>
  </ComposerPrimitive.AttachmentDropzone>
);

/* ------------------------------------------------------------------ */
/*  Empty state — greeting + hero composer + suggestion chips          */
/* ------------------------------------------------------------------ */

const ThreadEmpty: FC<{ opts: ThreadOptions }> = ({ opts }) => (
  <div
    className={cn(
      "mx-auto flex min-h-full w-full flex-col items-center justify-start sm:justify-center",
      opts.compact ? "max-w-md px-5 py-8" : "max-w-3xl px-4 py-12 sm:px-8",
    )}
  >
    {opts.emptyIcon ?? (
      <Image
        src="/artispreneur-logo.png"
        alt="Artispreneur"
        width={64}
        height={64}
        className="h-16 w-16 rounded-full shadow-ap"
        priority
      />
    )}
    <h2
      className={cn(
        "text-center font-display font-bold text-ink",
        opts.compact ? "mt-4 text-xl" : "mt-5 text-2xl sm:text-3xl",
      )}
    >
      {opts.emptyTitle ?? "What can I help you build today?"}
    </h2>
    <p className="mt-2 max-w-md text-center text-sm text-ink-soft">
      {opts.emptySubtitle ??
        "One agent for your whole artist business — EPKs, releases, booking, press, sync, and the business behind it all. Complete Artist profile to make every answer specific to you."}
    </p>
    <div className={cn("w-full", opts.compact ? "mt-5" : "mt-8")}>
      <Composer hero={!opts.compact} placeholder={opts.placeholder} addons={opts.composerAddons} />
      {opts.composerNote}
    </div>
    <div
      className={cn(
        "mt-6 gap-2",
        opts.compact ? "flex w-full flex-col" : "grid w-full grid-cols-1 gap-3 sm:grid-cols-2",
      )}
    >
      {(opts.starters ?? STARTERS).map((s, i) => (
        <ThreadPrimitive.Suggestion
          key={s.title}
          prompt={s.prompt}
          style={{ animationDelay: `${Math.min(i, 3) * 60}ms` }}
          className={cn(
            "animate-message-in border border-line bg-white text-sm text-ink-soft transition hover:border-brand/60 hover:shadow-ap",
            opts.compact ? "rounded-ap px-3.5 py-2.5 text-left" : "rounded-ap px-4 py-3 text-left",
          )}
        >
          {opts.compact ? (
            s.title
          ) : (
            <>
              <span className="block font-semibold text-ink">{s.title}</span>
              <span className="mt-0.5 block text-xs leading-snug text-ink-faint">
                {s.prompt.split(/[:?.]/)[0].slice(0, 90)}
              </span>
            </>
          )}
        </ThreadPrimitive.Suggestion>
      ))}
    </div>
    {opts.recentChats && opts.recentChats.length > 0 ? (
      <div className={cn("w-full", opts.compact ? "mt-6" : "mt-8")}>
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
          <ClockCounterClockwise className="h-3.5 w-3.5" aria-hidden /> Recent chats
        </p>
        <div className="mx-auto mt-2 flex max-w-md flex-col gap-1">
          {opts.recentChats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => opts.onOpenChat?.(c.id)}
              className="truncate rounded-lg border border-line bg-elevated px-3.5 py-2 text-left text-sm text-ink-soft transition hover:border-brand/60 hover:text-brand"
            >
              {c.title}
            </button>
          ))}
        </div>
      </div>
    ) : null}
  </div>
);

/* ------------------------------------------------------------------ */
/*  Messages — Claude-style: clean assistant text, subtle user bubble  */
/* ------------------------------------------------------------------ */

const UserMessage: FC = () => (
  <MessagePrimitive.Root className="animate-message-in flex w-full justify-end py-2">
    <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-muted px-4 py-2.5 text-[15px] leading-relaxed text-ink sm:max-w-[75%]">
      <div className="mb-1 flex flex-wrap justify-end gap-1.5 empty:hidden">
        <MessagePrimitive.Attachments components={{ Attachment: MessageAttachmentChip }} />
      </div>
      <MessagePrimitive.Content
        components={{
          Text: ({ text }) => <span className="whitespace-pre-wrap">{text}</span>,
        }}
      />
    </div>
  </MessagePrimitive.Root>
);

const FEEDBACK_BTN =
  "rounded-lg p-1.5 text-ink-faint transition hover:bg-muted hover:text-ink data-[submitted=true]:bg-brand/10 data-[submitted=true]:text-brand";

const FeedbackButtons: FC = () => (
  <>
    <ActionBarPrimitive.FeedbackPositive className={FEEDBACK_BTN} title="Helpful">
      <ThumbsUp className="h-4 w-4" aria-hidden />
    </ActionBarPrimitive.FeedbackPositive>
    <ActionBarPrimitive.FeedbackNegative className={FEEDBACK_BTN} title="Not helpful">
      <ThumbsDown className="h-4 w-4" aria-hidden />
    </ActionBarPrimitive.FeedbackNegative>
  </>
);

/** Collapsible "Thinking" wrapper around the model's reasoning stream. */
const ThinkingGroup: FC<{ children?: ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-ink-faint transition hover:bg-muted hover:text-ink"
      >
        <Sparkle className="h-3.5 w-3.5" aria-hidden />
        Thinking
        {open ? <CaretUp className="h-3 w-3" aria-hidden /> : <CaretDown className="h-3 w-3" aria-hidden />}
      </button>
      {open ? (
        <div className="ml-2 mt-1 border-l-2 border-line pl-3">{children}</div>
      ) : null}
    </div>
  );
};

const ThinkingPart: FC<{ text: string }> = ({ text }) => (
  <p className="whitespace-pre-wrap py-0.5 text-[13px] leading-relaxed text-ink-faint">{text}</p>
);

const AssistantActionBar: FC<{ showFeedback?: boolean }> = ({ showFeedback }) => {
  const isRetryableError = useAuiState((s) =>
    s.message.content.some(
      (part) =>
        part.type === "text" &&
        (part.text.includes("The agent hit an error:") || part.text.includes(EMPTY_REPLY_NOTICE)),
    ),
  );
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      className={cn(
        "mt-1 flex items-center gap-0.5 transition-opacity focus-within:opacity-100 hover:opacity-100 group-hover:opacity-100",
        isRetryableError ? "opacity-100" : "opacity-0",
      )}
    >
      <ActionBarPrimitive.Copy
        copiedDuration={2000}
        className="rounded-lg p-1.5 text-ink-faint transition hover:bg-muted hover:text-ink"
        title="Copy"
      >
        <CopyIcon className="h-4 w-4" />
      </ActionBarPrimitive.Copy>
      <ActionBarPrimitive.Reload
        className={cn(
          "flex items-center gap-1 rounded-lg p-1.5 text-ink-faint transition hover:bg-muted hover:text-ink",
          isRetryableError && "border border-line bg-elevated px-2.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand",
        )}
        title={isRetryableError ? "Retry" : "Regenerate"}
      >
        <ReloadIcon className="h-4 w-4" />
        {isRetryableError ? <span>Retry</span> : null}
      </ActionBarPrimitive.Reload>
      {showFeedback ? <FeedbackButtons /> : null}
    </ActionBarPrimitive.Root>
  );
};

const AssistantMessageBase: FC<{ showFeedback?: boolean }> = ({ showFeedback }) => (
  <MessagePrimitive.Root className="animate-message-in group w-full py-4">
    <MessagePrimitive.Content
      components={{
        Text: AssistantText,
        ReasoningGroup: ThinkingGroup,
        Reasoning: ThinkingPart,
      }}
    />
    <AssistantActionBar showFeedback={showFeedback} />
  </MessagePrimitive.Root>
);

const AssistantMessage: FC = () => <AssistantMessageBase />;
const AssistantMessageWithFeedback: FC = () => <AssistantMessageBase showFeedback />;

/** "Artie is thinking" row while a run is active with no reply content yet. */
const ThinkingRow: FC = () => {
  const show = useAuiState((s) => {
    if (!s.thread.isRunning) return false;
    const msgs = s.thread.messages;
    const last = msgs[msgs.length - 1];
    if (!last) return true;
    if (last.role !== "assistant") return true;
    return !last.content.some(
      (p) => (p.type === "text" && p.text.trim().length > 0) || p.type === "tool-call",
    );
  });
  if (!show) return null;
  return (
    <div className="animate-message-in py-4">
      <ThinkingLoader phases={["Artie is thinking"]} />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Thread                                                             */
/* ------------------------------------------------------------------ */

const ArtispreneurThread: FC<{ className?: string; options?: ThreadOptions }> = ({
  className,
  options = {},
}) => (
  <ThreadPrimitive.Root className={cn("flex h-full min-h-0 flex-col overflow-hidden", className)}>
    <ThreadPrimitive.Empty>
      <div className="h-full overflow-y-auto">
        <ThreadEmpty opts={options} />
      </div>
    </ThreadPrimitive.Empty>

    <ThreadPrimitive.If empty={false}>
      <ThreadPrimitive.Viewport
        className={cn("relative flex-1 overflow-y-auto overflow-x-clip scroll-pb-20", options.compact ? "px-4" : "px-4 sm:px-8")}
      >
        <div className={cn("mx-auto w-full py-6", options.compact ? "max-w-full" : "max-w-3xl")}>
          <ThreadPrimitive.Messages
            components={{
              UserMessage,
              AssistantMessage: options.showFeedback ? AssistantMessageWithFeedback : AssistantMessage,
            }}
          />
          <ThinkingRow />
        </div>
        <ThreadPrimitive.ViewportFooter className="pointer-events-none sticky bottom-0 flex justify-center pb-2">
          <ThreadPrimitive.ScrollToBottom
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-line bg-elevated text-ink-soft shadow-ap transition hover:text-brand"
            title="Scroll to latest"
          >
            <ArrowDownIcon className="h-4 w-4" />
          </ThreadPrimitive.ScrollToBottom>
        </ThreadPrimitive.ViewportFooter>
      </ThreadPrimitive.Viewport>
      <div className={cn("pb-[max(1rem,env(safe-area-inset-bottom))]", options.compact ? "px-3" : "px-4 sm:px-8")}>
        <div className={cn("mx-auto w-full", options.compact ? "max-w-full" : "max-w-3xl")}>
          <Composer placeholder={options.placeholder} addons={options.composerAddons} />
          {options.composerNote}
          <p className="mt-2 text-center text-[11px] text-ink-faint">
            Artie can make mistakes. 👍 or 👎 teach it your taste. Business filings are always reviewed and submitted by you.
          </p>
        </div>
      </div>
    </ThreadPrimitive.If>
  </ThreadPrimitive.Root>
);

export default ArtispreneurThread;
