"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FeedbackAdapter } from "@assistant-ui/react";
import { CaretDown, ChatsCircle, PencilSimple, Trash } from "@phosphor-icons/react";
import AgentChat from "@/components/agent/AgentChat";
import { createArtispreneurAdapter } from "@/lib/agent/adapter";
import type { DeskConversation, DeskMessage, DeskStarter } from "@/lib/desks/config";
import { cn } from "@/lib/utils";
import { DeskTile, deskFetch, timeAgo } from "./ui";
import { SkillGamePlan } from "@/components/tools/SkillGamePlan";

export interface ChatRequest {
  /** Bumps to trigger. */
  nonce: number;
  kind: "new" | "open";
  conversationId?: string;
  seed?: string;
  /** Flagship skill slug from Artist Shop / First Session deep-link. */
  skillSlug?: string;
}

interface Props {
  deskId: string;
  deskName: string;
  kind: string;
  baseKind: string;
  starters: DeskStarter[];
  conversations: DeskConversation[];
  request: ChatRequest | null;
  onActivity: () => void;
  onItemSaved: (itemId: string) => void;
  onOpenItem: (itemId: string) => void;
}

interface Session {
  key: string;
  conversationId: string | null;
  initialMessages: DeskMessage[];
  seed: string | null;
  skillSlug: string | null;
}

export default function DeskChatPanel({
  deskId,
  deskName,
  kind,
  baseKind,
  starters,
  conversations,
  request,
  onActivity,
  onItemSaved,
  onOpenItem,
}: Props) {
  const [session, setSession] = useState<Session>({
    key: "new-0",
    conversationId: null,
    initialMessages: [],
    seed: null,
    skillSlug: null,
  });
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const convRef = useRef<string | null>(null);
  convRef.current = session.conversationId;

  const onActivityRef = useRef(onActivity);
  onActivityRef.current = onActivity;

  const startNew = (seed: string | null = null, skillSlug: string | null = null) =>
    setSession({
      key: `new-${Date.now()}`,
      conversationId: null,
      initialMessages: [],
      seed,
      skillSlug,
    });

  const open = async (conversationId: string) => {
    setMenuOpen(false);
    setLoading(true);
    try {
      const { messages } = await deskFetch<{ messages: DeskMessage[] }>(
        `/api/desks/${deskId}/conversations/${conversationId}`,
      );
      setSession({
        key: conversationId,
        conversationId,
        initialMessages: messages,
        seed: null,
        skillSlug: null,
      });
    } catch {
      startNew();
    } finally {
      setLoading(false);
    }
  };

  const remove = async (conversationId: string) => {
    if (!window.confirm("Delete this saved chat?")) return;
    await deskFetch(`/api/desks/${deskId}/conversations/${conversationId}`, { method: "DELETE" }).catch(() => null);
    if (session.conversationId === conversationId) startNew();
    onActivity();
  };

  // External requests: starter buttons, "Refine with agent", "Open source chat".
  const lastNonce = useRef<number | null>(null);
  useEffect(() => {
    if (!request || request.nonce === lastNonce.current) return;
    lastNonce.current = request.nonce;
    if (request.kind === "open" && request.conversationId) void open(request.conversationId);
    else startNew(request.seed ?? null, request.skillSlug ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  // One adapter per chat session. It carries the desk + conversation ids and
  // learns the conversation id the server assigns on the first message.
  const adapter = useMemo(
    () =>
      createArtispreneurAdapter({
        extraBody: () => ({
          deskId,
          conversationId: convRef.current,
          ...(session.skillSlug ? { skillSlug: session.skillSlug } : {}),
        }),
        onResponse: (res) => {
          const id = res.headers.get("x-conversation-id");
          if (id && id !== convRef.current) {
            convRef.current = id;
            setSession((s) => ({ ...s, conversationId: id }));
          }
        },
        onRunEnd: () => onActivityRef.current(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deskId, session.key],
  );

  const feedback = useMemo<FeedbackAdapter>(
    () => ({
      submit: ({ message, type }) => {
        const excerpt = message.content
          .map((p) => (p.type === "text" ? p.text : ""))
          .join("")
          .slice(0, 500);
        void deskFetch("/api/desks/feedback", {
          method: "POST",
          body: JSON.stringify({
            desk_id: deskId,
            conversation_id: convRef.current,
            rating: type === "positive" ? 1 : -1,
            excerpt,
          }),
        }).catch(() => null);
      },
    }),
    [deskId],
  );

  const active = conversations.find((c) => c.id === session.conversationId);

  return (
    <div className="flex h-full min-h-0 flex-col bg-bg">
      {/* Conversation bar */}
      <div className="relative flex items-center gap-2 border-b border-line px-3 py-2">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-muted"
          aria-expanded={menuOpen}
        >
          <ChatsCircle className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          <span className="truncate text-sm font-semibold text-ink">
            {session.conversationId ? (active?.title ?? "Saved chat") : "New chat"}
          </span>
          <span className="shrink-0 text-xs text-ink-faint">{conversations.length} saved</span>
          <CaretDown className={cn("h-3.5 w-3.5 shrink-0 text-ink-faint transition", menuOpen && "rotate-180")} />
        </button>
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            startNew();
          }}
          title="New chat"
          aria-label="New chat"
          className="rounded-lg p-2 text-ink-soft transition hover:bg-muted hover:text-ink"
        >
          <PencilSimple className="h-4 w-4" />
        </button>

        {menuOpen && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} aria-hidden />
            <div className="animate-fade-in absolute inset-x-3 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-xl border border-line bg-card p-1 shadow-ap">
              {conversations.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-ink-faint">
                  No saved chats yet. Every chat in this desk saves automatically.
                </p>
              ) : (
                conversations.map((c) => (
                  <div key={c.id} className="group flex items-center rounded-lg hover:bg-muted">
                    <button
                      type="button"
                      onClick={() => open(c.id)}
                      className="min-w-0 flex-1 px-3 py-2 text-left"
                    >
                      <span
                        className={cn(
                          "block truncate text-sm",
                          c.id === session.conversationId ? "font-semibold text-brand" : "text-ink",
                        )}
                      >
                        {c.title}
                      </span>
                      <span className="block text-[11px] text-ink-faint">
                        {c.message_count} messages · {timeAgo(c.updated_at)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(c.id)}
                      className="mr-1 rounded p-1.5 text-ink-faint transition hover:text-red-600 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                      title="Delete chat"
                      aria-label={`Delete ${c.title}`}
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {session.skillSlug && <SkillGamePlan slug={session.skillSlug} />}

      <div className="relative min-h-0 flex-1">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand" aria-label="Loading chat" />
          </div>
        ) : (
          <AgentChat
            key={session.key}
            adapter={adapter}
            feedback={feedback}
            initialMessages={session.initialMessages}
            seed={session.seed}
            onItemSaved={onItemSaved}
            onOpenItem={onOpenItem}
            className="h-full"
            threadOptions={{
              compact: true,
              emptyIcon: <DeskTile kind={kind} baseKind={baseKind} size="lg" />,
              emptyTitle: `${deskName} agent`,
              emptySubtitle: "Ask for anything this team handles. Finished work saves to your Library and Canvas.",
              starters,
              placeholder: `Ask the ${deskName.replace(/ Desk$/, "")} agent…`,
            }}
          />
        )}
      </div>
    </div>
  );
}
