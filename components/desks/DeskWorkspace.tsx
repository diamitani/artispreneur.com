"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChatsCircle, Files, SidebarSimple, SquaresFour, DownloadSimple } from "@phosphor-icons/react";
import { ITEM_TYPES, agentDisplayName, deskDefinition, deskStarters, type DeskItem, type DeskStarter, type ItemType } from "@/lib/desks/config";
import { cn } from "@/lib/utils";
import { getSkill } from "@/lib/skills/catalog";
import { AgentPortabilityModal } from "@/components/agent/AgentPortabilityModal";
import DeskCanvas from "./DeskCanvas";
import DeskChatPanel, { type ChatRequest } from "./DeskChatPanel";
import DeskLibrary from "./DeskLibrary";
import ItemEditor from "./ItemEditor";
import { DeskTile, SetupRequired, Spinner, deskFetch, useDeskDetail } from "./ui";

type View = "canvas" | "library" | "chat";

function useIsWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

export default function DeskWorkspace({ deskId, initialSkill = null, initialItem = null }: { deskId: string; initialSkill?: string | null; initialItem?: string | null }) {
  const { data, setData, error, refresh } = useDeskDetail(deskId);
  const wide = useIsWide();
  const [view, setView] = useState<View>("canvas");
  const [chatOpen, setChatOpen] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [chatRequest, setChatRequest] = useState<ChatRequest | null>(null);
  const [portabilityOpen, setPortabilityOpen] = useState(false);
  const [audience, setAudience] = useState<"artist" | "label">("artist");
  const nonce = useRef(0);
  const openedInitialItem = useRef(false);
  useEffect(() => {
    if (!data || !initialItem || openedInitialItem.current) return;
    openedInitialItem.current = true;
    // The server has already filtered this list by desk and owner. Never
    // fetch or display an arbitrary ID from a query string as an owned item.
    if (data.items.some(item => item.id === initialItem)) {
      setEditingId(initialItem);
      setView("library");
    }
  }, [data, initialItem]);


  // "chat" is a tab only on narrow screens; on wide screens chat is a side panel.
  const effectiveView: View = wide && view === "chat" ? "canvas" : view;

  const showChat = useCallback(
    (req: Omit<ChatRequest, "nonce">) => {
      nonce.current += 1;
      setChatRequest({ ...req, nonce: nonce.current });
      if (wide) setChatOpen(true);
      else setView("chat");
    },
    [wide],
  );

  const onItemSaved = useCallback(
    (itemId: string) => {
      setHighlightId(itemId);
      void refresh();
      setTimeout(() => setHighlightId((h) => (h === itemId ? null : h)), 4000);
    },
    [refresh],
  );

  const onOpenItem = useCallback(
    async (itemId: string) => {
      if (!data?.items.some((i) => i.id === itemId)) await refresh();
      setEditingId(itemId);
    },
    [data, refresh],
  );

  const patchLocal = (id: string, patch: Partial<DeskItem>) =>
    setData((d) => (d ? { ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) } : d));

  const moveItem = (id: string, x: number, y: number) => {
    patchLocal(id, { canvas_x: x, canvas_y: y });
    void deskFetch(`/api/desks/${deskId}/items/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ canvas_x: x, canvas_y: y }),
    }).catch(() => refresh());
  };

  const arrange = (positions: { id: string; x: number; y: number }[]) => {
    setData((d) => {
      if (!d) return d;
      const pos = new Map(positions.map((p) => [p.id, p]));
      return {
        ...d,
        items: d.items.map((i) => (pos.has(i.id) ? { ...i, canvas_x: pos.get(i.id)!.x, canvas_y: pos.get(i.id)!.y } : i)),
      };
    });
    void Promise.all(
      positions.map((p) =>
        deskFetch(`/api/desks/${deskId}/items/${p.id}`, {
          method: "PATCH",
          body: JSON.stringify({ canvas_x: p.x, canvas_y: p.y }),
        }),
      ),
    ).catch(() => refresh());
  };

  const createItem = async (type: ItemType, x?: number, y?: number) => {
    const { item } = await deskFetch<{ item: DeskItem }>(`/api/desks/${deskId}/items`, {
      method: "POST",
      body: JSON.stringify({
        type,
        title: type === "note" ? "New note" : `Untitled ${(ITEM_TYPES[type] ?? "doc").toLowerCase()}`,
        ...(x !== undefined && y !== undefined ? { canvas_x: x, canvas_y: y } : {}),
      }),
    });
    setData((d) => (d ? { ...d, items: [item, ...d.items] } : d));
    setEditingId(item.id);
  };

  // Arriving from the Artist Shop (?skill=slug): start that skill's chat once.
  const skillStarted = useRef(false);
  useEffect(() => {
    if (!data || skillStarted.current || !initialSkill) return;
    const skill = getSkill(initialSkill);
    if (!skill) return;
    skillStarted.current = true;
    showChat({ kind: "new", seed: skill.starter, skillSlug: skill.slug });
    window.history.replaceState(null, "", `/app/desks/${deskId}`);
  }, [data, initialSkill, deskId, showChat]);

  if (error?.setupRequired) return <SetupRequired message={error.message} detail={error.detail} />;
  if (error) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">{error.status === 404 ? "Team not found" : "Couldn't load this team"}</h1>
        <p className="mt-2 text-sm text-ink-soft">{error.message}</p>
        <Link href="/app/desks" className="mt-6 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep hover:text-white">
          Back to your team
        </Link>
      </div>
    );
  }
  if (!data) return <Spinner label="Loading team" />;

  const { desk, items, conversations } = data;
  const def = deskDefinition(desk.base_kind);
  const starters: DeskStarter[] = deskStarters(desk.base_kind, audience);
  const editing = items.find((i) => i.id === editingId) ?? null;
  const finalCount = items.filter((i) => i.status === "final").length;

  const chatPanel = (
    <DeskChatPanel
      deskId={desk.id}
      deskName={agentDisplayName(desk.name, desk.kind)}
      kind={desk.kind}
      baseKind={desk.base_kind}
      starters={starters}
      conversations={conversations}
      request={chatRequest}
      onActivity={refresh}
      onItemSaved={onItemSaved}
      onOpenItem={onOpenItem}
    />
  );

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-bg px-4 py-2 text-xs sm:px-5">
        <span className="font-semibold text-ink">Starter prompts</span>
        <div className="flex rounded-ap border border-line p-0.5" role="group" aria-label="Prompt audience">
          {(["artist", "label"] as const).map((mode) => (
            <button key={mode} type="button" aria-pressed={audience === mode} onClick={() => setAudience(mode)}
              className={cn("rounded px-3 py-1.5 font-semibold", audience === mode ? "bg-brand text-white" : "text-ink-soft hover:bg-muted")}>
              {mode === "artist" ? "Artist" : "Label / roster"}
            </button>
          ))}
        </div>
        {audience === "label" && <span className="text-ink-soft">Supply the artist and release brief in chat. Drafts need review; nothing is sent automatically.</span>}
      </div>
      {initialItem && data && !data.items.some(item => item.id === initialItem) && <p role="status" className="px-4 py-2 text-sm text-ink-soft">The requested saved output is not available in this team's loaded library. No other output was opened.</p>}
      {/* Desk header */}
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line bg-bg px-4 py-3 sm:px-5">
        <Link
          href="/app/desks"
          className="rounded-lg p-1.5 text-ink-faint transition hover:bg-muted hover:text-ink"
          title="All teams"
          aria-label="All teams"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          <DeskTile kind={desk.kind} baseKind={desk.base_kind} />
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold leading-tight text-ink">{agentDisplayName(desk.name, desk.kind)}</h1>
            <p className="hidden truncate text-xs text-ink-soft sm:block">{desk.tagline ?? def.tagline}</p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-xs text-ink-faint lg:inline">
            {items.length} {items.length === 1 ? "output" : "outputs"} · {finalCount} final
          </span>
          <div className="flex rounded-ap border border-line bg-muted p-0.5 text-xs font-semibold">
            <ViewTab active={effectiveView === "canvas"} onClick={() => setView("canvas")} icon={<SquaresFour className="h-4 w-4" />} label="Canvas" />
            <ViewTab active={effectiveView === "library"} onClick={() => setView("library")} icon={<Files className="h-4 w-4" />} label="Library" />
            {!wide && (
              <ViewTab active={effectiveView === "chat"} onClick={() => setView("chat")} icon={<ChatsCircle className="h-4 w-4" />} label="Chat" />
            )}
          </div>
          <button
            type="button"
            onClick={() => setPortabilityOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-ap border border-line px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-ink/30 hover:text-ink"
            title="Download or Export this agent and its skills"
          >
            <DownloadSimple className="h-4 w-4 text-brand" />
            <span className="hidden sm:inline">Export Agent</span>
          </button>
          {wide && (
            <button
              type="button"
              onClick={() => setChatOpen((o) => !o)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-ap border px-3 py-2 text-xs font-semibold transition",
                chatOpen ? "border-ink bg-ink text-white" : "border-line text-ink-soft hover:border-ink/30 hover:text-ink",
              )}
              aria-pressed={chatOpen}
            >
              <SidebarSimple className="h-4 w-4 -scale-x-100" aria-hidden />
              Agent
            </button>
          )}
        </div>
      </header>
      <AgentPortabilityModal
        isOpen={portabilityOpen}
        onClose={() => setPortabilityOpen(false)}
        currentDeskId={desk.id}
        currentDeskName={agentDisplayName(desk.name, desk.kind)}
        currentDeskKind={desk.kind}
      />

      <div className="flex min-h-0 flex-1">
        <main className={cn("min-h-0 min-w-0 flex-1", effectiveView === "chat" && "hidden")}>
          {effectiveView === "canvas" ? (
            <DeskCanvas
              items={items}
              accent={def.accent}
              starters={starters}
              highlightId={highlightId}
              onOpen={setEditingId}
              onMove={moveItem}
              onArrange={arrange}
              onCreate={(t, x, y) => void createItem(t, x, y)}
              onStarter={(s) => showChat({ kind: "new", seed: s.prompt })}
            />
          ) : effectiveView === "library" ? (
            <DeskLibrary
              items={items}
              accent={def.accent}
              collections={def.itemTypes}
              onOpen={setEditingId}
              onCreate={(t) => void createItem(t)}
            />
          ) : null}
        </main>

        {/* One stable host across breakpoints preserves the live chat and unsent text. */}
        <aside
          aria-label="Agent chat"
          className={cn(
            "min-h-0 min-w-0",
            wide ? "w-[440px] shrink-0 border-l border-line" : "flex-1",
            (wide ? !chatOpen : effectiveView !== "chat") && "hidden",
          )}
        >
          {chatPanel}
        </aside>
      </div>

      {editing && (
        <ItemEditor
          key={editing.id}
          item={editing}
          deskId={desk.id}
          accent={def.accent}
          onClose={() => setEditingId(null)}
          onSaved={(next) => patchLocal(next.id, next)}
          onDeleted={(id) => {
            setEditingId(null);
            setData((d) => (d ? { ...d, items: d.items.filter((i) => i.id !== id) } : d));
          }}
          onRefine={(prompt) => {
            setEditingId(null);
            showChat({ kind: "new", seed: prompt });
          }}
          onOpenConversation={(conversationId) => {
            setEditingId(null);
            showChat({ kind: "open", conversationId });
          }}
        />
      )}
    </div>
  );
}

function ViewTab({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 transition",
        active ? "bg-card text-ink shadow-sm" : "text-ink-soft hover:text-ink",
      )}
      aria-pressed={active}
      aria-label={label}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
