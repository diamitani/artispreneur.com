"use client";

import {
  ActionBarPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
} from "@assistant-ui/react";
import Image from "next/image";
import type { FC } from "react";
import { ArrowDown, ArrowUp, ArrowsClockwise, Copy, Square } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import Markdown from "./Markdown";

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

const STARTERS = [
  {
    title: "Write my artist bio",
    prompt: "Write my artist bio in three lengths: a one-line tagline, a 150-word Spotify bio, and a 300-word press bio. Ask me for my artist name, genre, and biggest credits first.",
  },
  {
    title: "Plan my next release",
    prompt: "Build me a release rollout plan for my next single: 4-week timeline, drop-week checklist, and what to post each day. Ask me for the release date and genre first.",
  },
  {
    title: "Find venues near me",
    prompt: "Help me find venues to pitch for my next show: what size rooms to target, how to find bookers, and a pitch email template. Ask me for my city and draw size first.",
  },
  {
    title: "Draft a split sheet",
    prompt: "Draft a split sheet for my upcoming collaboration: standard terms, what each field means, and how to bring it up without it getting awkward. Ask me for the collaborators and their contributions first.",
  },
];

/* ------------------------------------------------------------------ */
/*  Composer — the hero input, Perplexity-style                        */
/* ------------------------------------------------------------------ */

const Composer: FC<{ hero?: boolean }> = ({ hero }) => (
  <ComposerPrimitive.Root
    className={cn(
      "flex items-end gap-2 bg-elevated transition",
      hero
        ? "rounded-[28px] border border-line p-3 pl-5 shadow-ap"
        : "rounded-3xl border border-line p-2 pl-4 shadow-ap",
      "focus-within:border-brand/60 focus-within:shadow-ap",
    )}
  >
    <ComposerPrimitive.Input
      autoFocus
      placeholder="Ask anything…"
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
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg-muted text-ink transition hover:bg-line"
      >
        <StopIcon className="h-4 w-4" />
      </ComposerPrimitive.Cancel>
    </ThreadPrimitive.If>
  </ComposerPrimitive.Root>
);

/* ------------------------------------------------------------------ */
/*  Empty state — greeting + hero composer + suggestion chips          */
/* ------------------------------------------------------------------ */

const ThreadEmpty: FC = () => (
  <div className="mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-center px-4 py-12 sm:px-8">
    <Image
      src="/artispreneur-logo.png"
      alt="Artispreneur"
      width={64}
      height={64}
      className="h-16 w-16 rounded-full shadow-ap"
      priority
    />
    <h2 className="mt-6 text-center font-display text-3xl font-bold text-ink sm:text-4xl">
      What can I help you build today?
    </h2>
    <p className="mt-2 max-w-md text-center text-sm text-ink-soft">
      One agent for your whole artist business — EPKs, releases, booking,
      press, sync, and the business behind it all.
    </p>
    <div className="mt-8 w-full">
      <Composer hero />
    </div>
    <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
      {STARTERS.map((s, i) => (
        <ThreadPrimitive.Suggestion
          key={s.title}
          prompt={s.prompt}
          style={{ animationDelay: `${Math.min(i, 3) * 60}ms` }}
          className="animate-message-in rounded-full border border-line bg-elevated px-4 py-2 text-sm text-ink-soft transition hover:border-brand/60 hover:text-brand"
        >
          {s.title}
        </ThreadPrimitive.Suggestion>
      ))}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Messages — Claude-style: clean assistant text, subtle user bubble  */
/* ------------------------------------------------------------------ */

const UserMessage: FC = () => (
  <MessagePrimitive.Root className="animate-message-in flex w-full justify-end py-2">
    <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-bg-muted px-4 py-2.5 text-[15px] leading-relaxed text-ink sm:max-w-[75%]">
      <MessagePrimitive.Content
        components={{
          Text: ({ text }) => <span className="whitespace-pre-wrap">{text}</span>,
        }}
      />
    </div>
  </MessagePrimitive.Root>
);

const AssistantMessage: FC = () => (
  <MessagePrimitive.Root className="animate-message-in group w-full py-4">
    <MessagePrimitive.Content
      components={{
        Text: ({ text }) => <Markdown text={text} />,
      }}
    />
    <ActionBarPrimitive.Root
      hideWhenRunning
      className="mt-1 flex gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 hover:opacity-100 group-hover:opacity-100"
    >
      <ActionBarPrimitive.Copy
        copiedDuration={2000}
        className="rounded-lg p-1.5 text-ink-faint transition hover:bg-bg-muted hover:text-ink"
        title="Copy"
      >
        <CopyIcon className="h-4 w-4" />
      </ActionBarPrimitive.Copy>
      <ActionBarPrimitive.Reload
        className="rounded-lg p-1.5 text-ink-faint transition hover:bg-bg-muted hover:text-ink"
        title="Regenerate"
      >
        <ReloadIcon className="h-4 w-4" />
      </ActionBarPrimitive.Reload>
    </ActionBarPrimitive.Root>
  </MessagePrimitive.Root>
);

/* ------------------------------------------------------------------ */
/*  Thread                                                             */
/* ------------------------------------------------------------------ */

const ArtispreneurThread: FC<{ className?: string }> = ({ className }) => (
  <ThreadPrimitive.Root className={cn("flex h-full flex-col", className)}>
    <ThreadPrimitive.Empty>
      <ThreadEmpty />
    </ThreadPrimitive.Empty>

    <ThreadPrimitive.If empty={false}>
      <ThreadPrimitive.Viewport className="relative flex-1 overflow-y-auto px-4 sm:px-8">
        <div className="mx-auto w-full max-w-3xl py-6">
          <ThreadPrimitive.Messages
            components={{ UserMessage, AssistantMessage }}
          />
        </div>
        <ThreadPrimitive.ViewportFooter className="sticky bottom-0 flex justify-center pb-2">
          <ThreadPrimitive.ScrollToBottom
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-elevated text-ink-soft shadow-ap transition hover:text-brand"
            title="Scroll to latest"
          >
            <ArrowDownIcon className="h-4 w-4" />
          </ThreadPrimitive.ScrollToBottom>
        </ThreadPrimitive.ViewportFooter>
      </ThreadPrimitive.Viewport>
      <div className="px-4 pb-4 sm:px-8">
        <div className="mx-auto w-full max-w-3xl">
          <Composer />
          <p className="mt-2 text-center text-[11px] text-ink-faint">
            The agent can make mistakes. Business filings are always reviewed
            and submitted by you.
          </p>
        </div>
      </div>
    </ThreadPrimitive.If>
  </ThreadPrimitive.Root>
);

export default ArtispreneurThread;
