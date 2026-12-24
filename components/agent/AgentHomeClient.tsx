"use client";

import type { FeedbackAdapter } from "@assistant-ui/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CaretDown, Check, ClockCounterClockwise, FolderOpen, PencilSimple, Plus, Trash, X } from "@phosphor-icons/react";
import { BrandLockup } from "@/components/ui/primitives";
import { IA_SECTIONS } from "@/lib/ia";
import { SECTION_ICONS } from "@/components/shell/nav-icons";
import AgentChat from "./AgentChat";
import SkillPicker from "./SkillPicker";
import SavedConversationDrafts, { type SavedConversationDraft } from "./SavedConversationDrafts";
import UsageMeter from "./UsageMeter";
import { ArtieQuickStart } from "./ArtieQuickStart";
import { createArtispreneurAdapter } from "@/lib/agent/adapter";
import type { ChatSummary } from "@/lib/agent/history";
import type { ChatUsage } from "@/lib/agent/usage";
import type { StoredMessage } from "@/lib/agent/projects";
import { deskFetch, timeAgo } from "@/components/desks/ui";
import { cn } from "@/lib/utils";

interface Props {
  seed: string | null;
  /** `?c=` — reopen this saved chat (survives reloads). */
  conversationId: string | null;
}

interface Session {
  key: string;
  conversationId: string | null;
  initialMessages: StoredMessage[];
  seed: string | null;
}

type HistoryState = { status: "loading" } | { status: "ready"; deskId: string } | { status: "unsaved" };

/** Keep the open chat in the URL so a reload restores it. */
function setUrlChat(id: string | null) {
  const url = new URL(window.location.href);
  url.searchParams.delete("seed");
  url.searchParams.delete("t");
  if (id) url.searchParams.set("c", id);
  else url.searchParams.delete("c");
  window.history.replaceState(window.history.state, "", url.pathname + url.search);
}

/** The workspace's page links, mirrored in the chat sidebar so chat is never a dead end. */
const CHAT_PAGE_LINKS = IA_SECTIONS.map((s) => ({ href: s.href, label: s.label, icon: SECTION_ICONS[s.id] }));

/**
 * Ask Artie: the chat plus its saved history. Chats save to the artist's
 * Manager desk (desk_conversations), titled from the first message.
 */
export default function AgentHomeClient({ seed, conversationId }: Props) {
  const [history, setHistory] = useState<HistoryState>({ status: "loading" });
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [session, setSession] = useState<Session>({ key: "new-0", conversationId: null, initialMessages: [], seed });
  const [opening, setOpening] = useState(false);
  const [savedDrafts, setSavedDrafts] = useState<{ conversationId: string; items: SavedConversationDraft[] } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [usage, setUsage] = useState<ChatUsage | null>(null);
  const [modelId, setModelId] = useState("auto");
  const modelRef = useRef("auto");
  modelRef.current = modelId;
  // Skills attached from the composer's + menu; sent as skillSlugs on the next message.
  const [attachedSkills, setAttachedSkills] = useState<string[]>([]);
  const skillRef = useRef<string[]>([]);
  const updateAttachedSkills = useCallback((slugs: string[]) => {
    skillRef.current = slugs;
    setAttachedSkills(slugs);
  }, []);
  // Team specialist attached from the + menu (or ?specialist=<kind>); sent as deskKind.
  const [attachedSpecialist, setAttachedSpecialist] = useState<string | null>(null);
  const specialistRef = useRef<string | null>(null);
  const updateAttachedSpecialist = useCallback((kind: string | null) => {
    specialistRef.current = kind;
    setAttachedSpecialist(kind);
  }, []);
  // Deep links: /app?specialist=<kind> opens the one chat as that specialist;
  // /app?skill=<slug>[,<slug>] attaches skills (e.g. from a Run it button).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sp = params.get("specialist");
    if (sp) updateAttachedSpecialist(sp.slice(0, 40));
    const sk = params.get("skill");
    if (sk) {
      const slugs = sk.split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]{2,60}$/.test(s)).slice(0, 3);
      if (slugs.length) updateAttachedSkills(slugs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [modelOptions, setModelOptions] = useState<{ id: string; label: string; available: boolean }[]>([{ id: "auto", label: "Auto (recommended)", available: true }]);
  const [modelNote, setModelNote] = useState("Loading model options...");
  const [creditLabel, setCreditLabel] = useState("");
  const refreshCredits = useCallback(async () => {
    try {
      const res = await fetch("/api/credits", { cache: "no-store" });
      const data = await res.json();
      setCreditLabel(!res.ok ? "Credit balance unavailable" : !data.enabled ? "" : data.wallet ? `${data.wallet.total.toLocaleString()} credits` : "Credit balance unavailable");
    } catch { setCreditLabel("Credit balance unavailable"); }
  }, []);
  useEffect(() => {
    void refreshCredits();
    void fetch("/api/chat/models", { cache: "no-store" }).then(async (res) => {
      const data = await res.json();
      if (res.ok) { setModelOptions(data.models); setModelNote(data.note); }
      else setModelNote(data.error || "Model list unavailable right now. Auto still picks a working model for you.");
    }).catch(() => setModelNote("Model list unavailable right now. Auto still picks a working model for you."));
  }, [refreshCredits]);


  const deskId = history.status === "ready" ? history.deskId : null;
  const deskRef = useRef<string | null>(null);
  deskRef.current = deskId;
  const convRef = useRef<string | null>(null);
  convRef.current = session.conversationId;

  const refresh = useCallback(async () => {
    try {
      const data = await deskFetch<{ available: boolean; deskId: string | null; conversations: ChatSummary[] }>("/api/chat/history");
      if (data.available && data.deskId) {
        setHistory({ status: "ready", deskId: data.deskId });
        setChats(data.conversations);
        return data.deskId;
      }
    } catch {
      /* signed out or DB not set up: chat still works, unsaved */
    }
    setHistory((h) => (h.status === "ready" ? h : { status: "unsaved" }));
    return null;
  }, []);

  const refreshUsage = useCallback(async () => {
    try {
      const res = await fetch("/api/chat/usage", { cache: "no-store" });
      if (res.ok) setUsage((await res.json()) as ChatUsage);
    } catch {
      /* the counter is a hint; the server still enforces the limit */
    }
  }, []);
  useEffect(() => {
    void refreshUsage();
  }, [refreshUsage]);

  const startNew = useCallback((nextSeed: string | null = null) => {
    setMenuOpen(false);
    setNotice(null);
    setSession({ key: `new-${Date.now()}`, conversationId: null, initialMessages: [], seed: nextSeed });
    setUrlChat(null);
  }, []);

  const open = useCallback(async (id: string, desk: string) => {
    setMenuOpen(false);
    setOpening(true);
    try {
      const { messages, items } = await deskFetch<{ messages: StoredMessage[]; items?: SavedConversationDraft[] }>(`/api/desks/${desk}/conversations/${id}`);
      setSavedDrafts({ conversationId: id, items: items ?? [] });
      setSession({ key: id, conversationId: id, initialMessages: messages, seed: null });
      setUrlChat(id);
      setNotice(null);
    } catch {
      startNew();
      setNotice("That chat couldn't be opened. It may have been deleted.");
    } finally {
      setOpening(false);
    }
  }, [startNew]);

  // First load: fetch the list, then reopen ?c= if present.
  useEffect(() => {
    let live = true;
    void refresh().then((desk) => {
      if (live && desk && conversationId) void open(conversationId, desk);
    });
    return () => {
      live = false;
    };
  }, [refresh, open, conversationId]);

  const rename = async () => {
    if (!renaming || !deskId) return;
    const title = renaming.title.trim();
    if (!title) return;
    try {
      await deskFetch(`/api/desks/${deskId}/conversations/${renaming.id}`, { method: "PATCH", body: JSON.stringify({ title }) });
      setChats((list) => list.map((c) => (c.id === renaming.id ? { ...c, title: title.slice(0, 80) } : c)));
      setRenaming(null);
    } catch {
      setNotice("Couldn't rename that chat. Try again.");
    }
  };

  const remove = async (chat: ChatSummary) => {
    if (!deskId || !window.confirm(`Delete "${chat.title}"? This can't be undone.`)) return;
    try {
      await deskFetch(`/api/desks/${deskId}/conversations/${chat.id}`, { method: "DELETE" });
      setChats((list) => list.filter((c) => c.id !== chat.id));
      if (session.conversationId === chat.id) startNew();
    } catch {
      setNotice("Couldn't delete that chat. Try again.");
    }
  };

  // One adapter per chat: saves into Manager and learns the new chat's id.
  const adapter = useMemo(
    () =>
      createArtispreneurAdapter({
        extraBody: () => ({ modelId: modelRef.current, ...(skillRef.current.length ? { skillSlugs: skillRef.current } : {}), ...(specialistRef.current ? { deskKind: specialistRef.current } : {}), ...(deskRef.current ? { deskId: deskRef.current, conversationId: convRef.current } : {}) }),
        onResponse: (res) => {
          // The message was accepted: attached skills belong to it now, so clear the composer chips.
          if (res.ok) updateAttachedSkills([]);
          const id = res.headers.get("x-conversation-id");
          if (id && id !== convRef.current) {
            convRef.current = id;
            setSession((s) => ({ ...s, conversationId: id }));
            setUrlChat(id);
          }
        },
        onRunEnd: () => {
          void refresh();
          void refreshUsage();
          void refreshCredits();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session.key],
  );

  const feedback = useMemo<FeedbackAdapter>(() => ({
    submit: ({ message, type }) => {
      const responseExcerpt = message.content
        .filter((part) => part.type === "text")
        .map((part) => ("text" in part ? part.text : ""))
        .join("")
        .slice(0, 4_000);
      if (!responseExcerpt) return;
      void fetch("/api/agent-feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sentiment: type, responseExcerpt, pagePath: window.location.pathname }),
      });
    },
  }), []);

  /** One chat list, shared by the desktop sidebar and the mobile dropdown. */
  const renderChatList = () =>
    chats.map((c) => (
      <div key={c.id} role="listitem" className="group flex items-center rounded-lg hover:bg-muted">
        {renaming?.id === c.id ? (
          <form
            className="flex min-w-0 flex-1 items-center gap-1 px-2 py-1.5"
            onSubmit={(e) => { e.preventDefault(); void rename(); }}
          >
            <input
              autoFocus
              value={renaming.title}
              maxLength={80}
              onChange={(e) => setRenaming({ id: c.id, title: e.target.value })}
              onKeyDown={(e) => { if (e.key === "Escape") setRenaming(null); }}
              aria-label="Chat name"
              className="min-w-0 flex-1 rounded-md border border-line bg-bg px-2 py-1 text-sm text-ink outline-none focus:border-brand"
            />
            <button type="submit" aria-label="Save name" title="Save name" className="rounded p-1.5 text-ink-soft hover:text-ink">
              <Check className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setRenaming(null)} aria-label="Cancel rename" title="Cancel" className="rounded p-1.5 text-ink-faint hover:text-ink">
              <X className="h-3.5 w-3.5" />
            </button>
          </form>
        ) : (
          <>
            <button type="button" onClick={() => deskId && open(c.id, deskId)} className="min-w-0 flex-1 px-3 py-2 text-left">
              <span className={cn("block truncate text-sm", c.id === session.conversationId ? "font-semibold text-brand" : "text-ink")}>
                {c.title}
              </span>
              <span className="block text-[11px] text-ink-faint">
                {c.message_count} messages · {timeAgo(c.updated_at)}
              </span>
            </button>
            <div className="mr-1 flex shrink-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100">
              <button type="button" onClick={() => setRenaming({ id: c.id, title: c.title })} aria-label={`Rename ${c.title}`} title="Rename" className="rounded p-1.5 text-ink-faint transition hover:text-ink">
                <PencilSimple className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => remove(c)} aria-label={`Delete ${c.title}`} title="Delete" className="rounded p-1.5 text-ink-faint transition hover:text-red-600">
                <Trash className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )}
      </div>
    ));

  const active = chats.find((c) => c.id === session.conversationId);
  const waiting = opening || (Boolean(conversationId) && history.status === "loading");

  return (
    <div className="flex h-full min-h-0">
      {/* Desktop thread sidebar: every saved chat one tap away, plus the projects workspace. Mobile keeps the history dropdown in the header. */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-card lg:flex">
        <div className="flex h-14 items-center border-b border-line px-4">
          <BrandLockup href="/app/home" size={30} />
        </div>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="text-sm font-semibold text-ink">Chats</span>
          {history.status === "ready" ? <span className="text-xs text-ink-faint">{chats.length} saved chats</span> : null}
        </div>
        <div className="space-y-2 border-b border-line p-3">
          <button
            type="button"
            onClick={() => startNew()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden /> New chat
          </button>
          <Link
            href="/app/threads"
            className="flex w-full items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink-soft transition hover:bg-muted hover:text-ink"
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden /> Projects workspace
          </Link>
        </div>
        <nav aria-label="Workspace pages" className="border-b border-line px-2 py-2">
          <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">Pages</p>
          <ul className="space-y-0.5">
            {CHAT_PAGE_LINKS.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-ink-soft transition hover:bg-muted hover:text-ink"
                >
                  <page.icon className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-h-0 flex-1 overflow-y-auto p-1" role="list" aria-label="Saved chats">
          {history.status === "ready" ? (
            chats.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-ink-faint">No saved chats yet. Every chat saves automatically.</p>
            ) : (
              renderChatList()
            )
          ) : (
            <p className="px-3 py-4 text-center text-xs text-ink-faint">
              {history.status === "unsaved" ? "History isn't available right now; this chat won't be saved" : "Loading your chats…"}
            </p>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
      <div className="relative flex shrink-0 items-center gap-2 border-b border-line px-3 py-2">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          disabled={history.status !== "ready"}
          aria-expanded={menuOpen}
          aria-label="Chat history"
          title="Chat history"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-muted disabled:cursor-default disabled:hover:bg-transparent"
        >
          <ClockCounterClockwise className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          <span className="truncate text-sm font-semibold text-ink">
            {session.conversationId ? (active?.title ?? "Saved chat") : "New chat"}
          </span>
          {history.status === "ready" ? (
            <>
              <span className="shrink-0 text-xs text-ink-faint">{chats.length} saved chats</span>
              <CaretDown className={cn("h-3.5 w-3.5 shrink-0 text-ink-faint transition", menuOpen && "rotate-180")} aria-hidden />
            </>
          ) : history.status === "unsaved" ? (
            <span className="shrink-0 text-xs text-ink-faint">History isn&apos;t available right now; this chat won&apos;t be saved</span>
          ) : null}
        </button>
        <label className="flex items-center gap-1.5 text-[11px] text-ink-faint">
          <span className="hidden sm:inline">Model</span>
          <select
            aria-label="Chat model"
            title={modelNote}
            value={modelId}
            onChange={(event) => setModelId(event.target.value)}
            className="max-w-[140px] truncate rounded-md border border-line bg-elevated px-1.5 py-1 text-[11px] text-ink-soft"
          >
            {modelOptions.map((model) => <option key={model.id} value={model.id} disabled={!model.available}>{model.label}{model.available ? "" : " - not enabled"}</option>)}
          </select>
        </label>
        <Link href="/app/booking-follow-up" className="shrink-0 rounded-lg border border-line px-2 py-1.5 text-xs font-semibold text-ink-soft hover:bg-muted hover:text-ink" aria-label="Follow up on a booking">Booking follow-up</Link>
        {creditLabel && <a className="hidden text-[11px] font-semibold text-brand hover:underline md:inline" href="/app/settings#credits">{creditLabel}</a>}
        <button
          type="button"
          onClick={() => startNew()}
          aria-label="New chat"
          title="New chat"
          className="flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-muted hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden /> New chat
        </button>

        {menuOpen && history.status === "ready" ? (
          <>
            <div className="fixed inset-0 z-20" onClick={() => { setMenuOpen(false); setRenaming(null); }} aria-hidden />
            <div role="list" aria-label="Saved chats" className="animate-fade-in absolute inset-x-3 top-full z-30 mt-1 max-h-96 overflow-y-auto rounded-xl border border-line bg-card p-1 shadow-ap">
              {chats.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-ink-faint">No saved chats yet. Every chat saves automatically.</p>
              ) : (
                renderChatList()
              )}
            </div>
          </>
        ) : null}
      </div>

      {notice ? (
        <p role="status" className="border-b border-line bg-muted px-4 py-2 text-xs text-ink-soft">{notice}</p>
      ) : null}


      <ArtieQuickStart usage={usage} />
      {savedDrafts?.conversationId === session.conversationId && !waiting ? (
        <SavedConversationDrafts items={savedDrafts.items} />
      ) : null}
      <div className="relative min-h-0 flex-1">
        {waiting ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand" role="status" aria-label="Loading chat" />
          </div>
        ) : (
          <AgentChat
            key={session.key}
            adapter={adapter}
            feedback={feedback}
            initialMessages={session.initialMessages}
            seed={session.seed}
            className="h-full"
            threadOptions={{ emptySubtitle: "Ask about your next release, booking, EPK or artist business. Start with what you know. No profile setup is required to ask a question.", composerNote: <UsageMeter usage={usage} />, composerAddons: <SkillPicker selected={attachedSkills} onChange={updateAttachedSkills} specialist={attachedSpecialist} onSpecialistChange={updateAttachedSpecialist} />, recentChats: chats.slice(0, 4).map((c) => ({ id: c.id, title: c.title })), onOpenChat: (id) => { if (deskId) void open(id, deskId); } }}
          />
        )}
      </div>
      </div>
    </div>
  );
}
