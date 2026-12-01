"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, ChatsCircle, CheckCircle, Files, Plus, X, Cpu } from "@phosphor-icons/react";
import { DESKS, DESK_KINDS, agentDisplayName, type DeskKind, type DeskSummary } from "@/lib/desks/config";
import { cn } from "@/lib/utils";
import { AgentPortabilityModal } from "@/components/agent/AgentPortabilityModal";
import { DeskApiError, DeskTile, SetupRequired, Spinner, deskAccent, deskFetch, timeAgo } from "./ui";

export default function DesksHome() {
  const [desks, setDesks] = useState<DeskSummary[] | null>(null);
  const [error, setError] = useState<DeskApiError | null>(null);
  const [creating, setCreating] = useState(false);
  const [portabilityOpen, setPortabilityOpen] = useState(false);

  useEffect(() => {
    deskFetch<{ desks: DeskSummary[] }>("/api/desks")
      .then((d) => setDesks(d.desks))
      .catch((e) => setError(e instanceof DeskApiError ? e : new DeskApiError("Couldn't load teams", 500, false)));
  }, []);

  if (error?.setupRequired) return <SetupRequired message={error.message} detail={error.detail} />;
  if (error) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Couldn&apos;t load your teams</h1>
        <p className="mt-2 text-sm text-ink-soft">{error.message}</p>
      </div>
    );
  }
  if (!desks) return <Spinner label="Loading teams" />;

  const main = desks.find((d) => d.kind === "main");
  const others = desks.filter((d) => d.kind !== "main");
  const totals = desks.reduce(
    (a, d) => ({
      items: a.items + d.item_count,
      final: a.final + d.final_count,
      chats: a.chats + d.conversation_count,
    }),
    { items: 0, final: 0, chats: 0 },
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">Workspace</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">Your AI agent team</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            Your own label staff: each agent runs one side of your music business, with its own role, a library
            of finished work, and a canvas to lay it all out.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPortabilityOpen(true)}
            className="inline-flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink shadow-ap transition hover:border-ink/30"
          >
            <Cpu className="h-4 w-4 text-brand" weight="bold" aria-hidden />
            Agent Portability
          </button>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep"
          >
            <Plus className="h-4 w-4" weight="bold" aria-hidden />
            New agent
          </button>
        </div>
      </div>

      {main && (
        <Link
          href={`/app/desks/${main.id}`}
          className="group relative mt-8 block overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-ap transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-20px_rgb(13_13_18/0.6)] sm:p-8"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              background:
                "radial-gradient(600px 240px at 90% -10%, rgb(192 39 45 / 0.55), transparent 60%), radial-gradient(420px 200px at 10% 120%, rgb(217 119 6 / 0.35), transparent 60%)",
            }}
            aria-hidden
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <DeskTile kind="main" baseKind="main" size="lg" inverted />
              <div>
                <h2 className="font-display text-2xl font-bold">{agentDisplayName(main.name, main.kind)}</h2>
                <p className="mt-1 max-w-md text-sm text-white/70">{main.tagline ?? DESKS.main.tagline}</p>
              </div>
            </div>
            <div className="flex items-center gap-6 sm:gap-8">
              <Stat label="Outputs" value={totals.items} />
              <Stat label="Final" value={totals.final} />
              <Stat label="Chats" value={totals.chats} />
              <ArrowRight
                className="hidden h-6 w-6 text-white/60 transition group-hover:translate-x-1 group-hover:text-white sm:block"
                aria-hidden
              />
            </div>
          </div>
        </Link>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {others.map((d, i) => (
          <DeskCard key={d.id} desk={d} index={i} />
        ))}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex min-h-[188px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-sm font-medium text-ink-faint transition hover:border-brand/50 hover:bg-brand/[0.03] hover:text-brand"
        >
          <Plus className="h-6 w-6" aria-hidden />
          Add a custom agent
          <span className="text-xs font-normal">Sync, merch, fan club… anything</span>
        </button>
      </div>

      {creating && <NewDeskDialog onClose={() => setCreating(false)} />}
      <AgentPortabilityModal isOpen={portabilityOpen} onClose={() => setPortabilityOpen(false)} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/60">{label}</p>
    </div>
  );
}

function DeskCard({ desk, index }: { desk: DeskSummary; index: number }) {
  const accent = deskAccent(desk.base_kind);
  const pct = desk.item_count ? Math.round((desk.final_count / desk.item_count) * 100) : 0;
  const name = agentDisplayName(desk.name, desk.kind);
  return (
    <div
      style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
      className="animate-message-in group relative flex min-h-[188px] flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-ap transition hover:-translate-y-0.5 hover:border-transparent hover:shadow-[0_18px_40px_-18px_rgb(13_13_18/0.35)]"
    >
    <Link
      href={`/app/desks/${desk.id}`}
      className="flex flex-1 flex-col p-5 pb-1"
    >
      <span
        className="absolute inset-x-0 top-0 h-1 opacity-0 transition group-hover:opacity-100"
        style={{ background: accent }}
        aria-hidden
      />
      <div className="flex items-start justify-between gap-3">
        <DeskTile kind={desk.kind} baseKind={desk.base_kind} />
        <span className="text-[11px] text-ink-faint">{timeAgo(desk.updated_at)}</span>
      </div>
      <h3 className="mt-4 font-display text-lg font-bold text-ink">{name}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
        {desk.tagline ?? DESKS[desk.base_kind as DeskKind]?.tagline}
      </p>
      <div className="mt-auto pt-4">
        <div className="flex items-center gap-4 text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <Files className="h-3.5 w-3.5" aria-hidden /> {desk.item_count}
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckCircle className="h-3.5 w-3.5" aria-hidden /> {desk.final_count} final
          </span>
          <span className="inline-flex items-center gap-1">
            <ChatsCircle className="h-3.5 w-3.5" aria-hidden /> {desk.conversation_count}
          </span>
        </div>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: accent }} />
        </div>
      </div>
    </Link>
    <Link
      href={`/app?specialist=${encodeURIComponent(desk.base_kind)}`}
      className="mx-5 mb-4 mt-2 inline-flex items-center gap-1.5 self-start rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand"
    >
      <ChatsCircle className="h-3.5 w-3.5" aria-hidden /> Chat as {name}
    </Link>
    </div>
  );
}

function NewDeskDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [baseKind, setBaseKind] = useState<DeskKind>("main");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      const { id } = await deskFetch<{ id: string }>("/api/desks", {
        method: "POST",
        body: JSON.stringify({ name, tagline, base_kind: baseKind }),
      });
      router.push(`/app/desks/${id}`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Couldn't create the team");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center sm:items-center">
      <div className="animate-fade-in absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <form
        onSubmit={submit}
        className="animate-message-in relative w-full max-w-lg rounded-t-2xl border border-line bg-card p-6 shadow-ap sm:rounded-2xl"
        role="dialog"
        aria-label="New agent"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">New agent</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-ink-faint hover:bg-muted" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <label className="mt-5 block text-xs font-semibold text-ink-soft">
          Name
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Sync Agent"
            className="mt-1.5 w-full rounded-ap border border-line bg-bg px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand/60"
          />
        </label>
        <label className="mt-4 block text-xs font-semibold text-ink-soft">
          What happens here? <span className="font-normal text-ink-faint">(optional)</span>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            maxLength={140}
            placeholder="Pitching my catalog to music supervisors"
            className="mt-1.5 w-full rounded-ap border border-line bg-bg px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand/60"
          />
        </label>
        <p className="mt-4 text-xs font-semibold text-ink-soft">Works like</p>
        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {DESK_KINDS.map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => setBaseKind(k)}
              className={cn(
                "flex items-center gap-2 rounded-ap border px-2.5 py-2 text-left text-xs font-medium transition",
                baseKind === k ? "border-ink bg-ink text-white" : "border-line text-ink-soft hover:border-ink/30",
              )}
            >
              <DeskTile kind={k} baseKind={k} size="sm" inverted={baseKind === k} />
              {DESKS[k].name}
            </button>
          ))}
        </div>
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-ap px-4 py-2.5 text-sm font-medium text-ink-soft hover:bg-muted">
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim() || saving}
            className="rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-40"
          >
            {saving ? "Creating…" : "Create team"}
          </button>
        </div>
      </form>
    </div>
  );
}
