"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { SERVICE_DOMAINS, type ArtistServiceItem, type ServiceCategory } from "@/lib/artist-economy";
import { cn } from "@/lib/utils";

type Tab = "hire" | "downloads" | "sell";
const TABS: { id: Tab; label: string }[] = [
  { id: "hire", label: "Hire music pros" },
  { id: "downloads", label: "Agents & skills" },
  { id: "sell", label: "Sell your services" },
];

interface DownloadCard { sku: string; kind: "skill" | "agent" | "bundle"; name: string; blurb: string; priceCents: number; flagship: boolean }

const money = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
const input = "w-full rounded-ap border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export function MarketplacePage() {
  const params = useSearchParams();
  const router = useRouter();
  const tab: Tab = (["hire", "downloads", "sell"] as const).find((t) => t === params?.get("tab")) ?? "hire";
  const setTab = (t: Tab) => router.replace(t === "hire" ? "/marketplace" : `/marketplace?tab=${t}`, { scroll: false });

  return (
    <div className="bg-bg">
      <section className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Marketplace</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Hire music pros. Take our agents with you.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">
            Book vetted creators for features, beats, mixing and studio time, paid through Stripe. Or download the
            agents and skills behind Artispreneur and run them in Claude, ChatGPT, Cursor or Grok.
          </p>
          <div role="tablist" aria-label="Marketplace sections" className="mt-8 flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                  tab === t.id ? "border-brand bg-brand text-white" : "border-line bg-card text-ink-soft hover:text-ink",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {tab === "hire" && <HirePros onSell={() => setTab("sell")} />}
        {tab === "downloads" && <Downloads highlight={params?.get("buy") ?? null} purchased={params?.get("purchased") ?? null} />}
        {tab === "sell" && <Sell />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hire music pros                                                     */
/* ------------------------------------------------------------------ */

function HirePros({ onSell }: { onSell: () => void }) {
  const [services, setServices] = useState<ArtistServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<ServiceCategory | "all">("all");
  const [q, setQ] = useState("");
  const [booking, setBooking] = useState<ArtistServiceItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (category !== "all") p.set("category", category);
      if (q) p.set("q", q);
      const res = await fetch(`/api/economy/services${p.toString() ? `?${p}` : ""}`);
      const data = await res.json();
      setServices(res.ok && Array.isArray(data.services) ? data.services : []);
    } catch {
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, [category, q]);

  useEffect(() => { void load(); }, [load]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[{ id: "all" as const, name: "All" }, ...SERVICE_DOMAINS].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setCategory(d.id)}
              className={cn(
                "whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition-colors",
                category === d.id ? "border-ink bg-ink text-white" : "border-line bg-card text-ink-soft hover:text-ink",
              )}
            >
              {d.name}
            </button>
          ))}
        </div>
        <input aria-label="Search services" className={cn(input, "sm:max-w-xs")} placeholder="Search vocals, mixing, studios…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <p className="mt-4 text-sm text-ink-soft">
        You pay the price shown, through Stripe, straight to the creator. Artispreneur keeps 10% of it as a platform fee.
        Delivery, files and revisions come from the creator.
      </p>

      {loading ? (
        <p className="py-16 text-center text-sm text-ink-soft">Loading listings…</p>
      ) : services.length === 0 ? (
        <div className="mt-8 rounded-ap border border-dashed border-line bg-card p-10 text-center">
          <h2 className="font-display text-2xl font-bold text-ink">Founding sellers wanted</h2>
          <p className="mx-auto mt-2 max-w-lg text-ink-soft">
            We&apos;re onboarding the first vetted producers, vocalists, engineers and studios now.
            List your service and be one of the first sellers artists see.
          </p>
          <button type="button" onClick={onSell} className="mt-5 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep">
            Become a founding seller
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <article key={s.id} className="flex flex-col justify-between rounded-ap border border-line bg-card p-5 shadow-ap">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">{s.category.replace("_", " ")}</p>
                <h3 className="mt-1 font-display text-lg font-bold text-ink">{s.title}</h3>
                <p className="text-sm text-ink-soft">{s.artistName}{s.location ? ` · ${s.location}` : ""}</p>
                <p className="mt-3 line-clamp-3 text-sm text-ink">{s.description}</p>
                <p className="mt-3 text-xs text-ink-soft">
                  {s.turnaroundDays}-day turnaround · {s.revisionsIncluded} revisions ·{" "}
                  {s.splitSheetPercentage ? `${s.splitSheetPercentage}% split` : "buyout, no split"}
                </p>
              </div>
              <button type="button" onClick={() => setBooking(s)} className="mt-4 rounded-ap bg-brand py-2.5 text-sm font-semibold text-white hover:bg-brand-deep">
                Book · {money(s.priceCents)}{s.pricingUnit !== "fixed" ? ` ${s.pricingUnit.replace("_", " ")}` : ""}
              </button>
            </article>
          ))}
        </div>
      )}
      {booking && <BookingDialog service={booking} onClose={() => setBooking(null)} />}
    </div>
  );
}

function BookingDialog({ service, onClose }: { service: ArtistServiceItem; onClose: () => void }) {
  const [units, setUnits] = useState(1);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [brief, setBrief] = useState("");
  const [reference, setReference] = useState("");
  const [acceptSplit, setAcceptSplit] = useState(!service.splitSheetPercentage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = service.priceCents * units;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/economy/services/${service.id}/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyerEmail, buyerName, units, briefNotes: brief, audioReferenceUrl: reference || undefined, acceptSplitTerms: acceptSplit }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Booking failed");
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="booking-title">
      <form onSubmit={submit} className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-ap border border-line bg-card p-6 shadow-ap-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">Book a service</p>
            <h2 id="booking-title" className="font-display text-xl font-bold text-ink">{service.title}</h2>
            <p className="text-sm text-ink-soft">with {service.artistName}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full px-2 text-xl text-ink-soft hover:text-ink">×</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Your name<input required className={cn(input, "mt-1")} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} /></label>
          <label className="text-sm">Your email<input required type="email" className={cn(input, "mt-1")} value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} /></label>
        </div>
        {service.pricingUnit !== "fixed" && (
          <label className="block text-sm">How many ({service.pricingUnit.replace("per_", "")}s)?
            <input type="number" min={1} max={50} className={cn(input, "mt-1")} value={units} onChange={(e) => setUnits(Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)))} />
          </label>
        )}
        <label className="block text-sm">What do you need?
          <textarea required minLength={10} rows={4} className={cn(input, "mt-1")} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Song, vibe, deadline, references…" />
        </label>
        <label className="block text-sm">Reference link (optional)
          <input type="url" className={cn(input, "mt-1")} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Drive, Dropbox or SoundCloud" />
        </label>
        {!!service.splitSheetPercentage && (
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={acceptSplit} onChange={(e) => setAcceptSplit(e.target.checked)} />
            I agree to a {service.splitSheetPercentage}% split on this work, documented with a split sheet on delivery.
          </label>
        )}
        <dl className="space-y-1 rounded-ap bg-muted p-4 text-sm">
          <div className="flex justify-between font-semibold text-ink"><dt>You pay</dt><dd>{money(total)}</dd></div>
          <div className="flex justify-between text-ink-soft"><dt>Creator receives</dt><dd>{money(Math.round(total * 0.9))}</dd></div>
          <div className="flex justify-between text-ink-soft"><dt>Artispreneur platform fee (10%)</dt><dd>{money(Math.round(total * 0.1))}</dd></div>
        </dl>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button type="submit" disabled={busy || !acceptSplit} className="w-full rounded-ap bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-50">
          {busy ? "Opening Stripe…" : "Continue to secure Stripe checkout"}
        </button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Agents & skills to download                                         */
/* ------------------------------------------------------------------ */

function Downloads({ highlight, purchased }: { highlight: string | null; purchased: string | null }) {
  const [catalog, setCatalog] = useState<DownloadCard[]>([]);
  const [owned, setOwned] = useState<string[]>([]);
  const [member, setMember] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState(purchased ? "Payment received. Your download unlocks as soon as Stripe confirms (usually seconds), and a copy of the link is on its way to your email." : "");
  const [showAllSkills, setShowAllSkills] = useState(false);

  useEffect(() => {
    void fetch("/api/downloads", { cache: "no-store" }).then(async (r) => {
      const d = await r.json();
      setCatalog(d.catalog ?? []);
      setOwned(d.owned ?? []);
      setMember(Boolean(d.member));
    }).catch(() => setMessage("Could not load downloads."));
  }, []);

  const has = (sku: string) => member || owned.includes(sku) || owned.includes("bundle:complete-library");

  async function buy(sku: string) {
    setBusy(sku);
    setMessage("");
    try {
      const r = await fetch("/api/downloads/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sku }) });
      const d = await r.json();
      if (r.status === 401 && d.signup) { window.location.assign(d.signup); return; }
      if (d.owned && d.download) { window.location.assign(d.download); return; }
      if (!r.ok || !d.url) { setMessage(d.error ?? "Could not start checkout."); return; }
      window.location.assign(d.url);
    } catch {
      setMessage("Could not start checkout. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const action = (item: DownloadCard, primary = false) => has(item.sku) ? (
    <a href={`/api/downloads/${encodeURIComponent(item.sku)}`} className={cn("inline-flex justify-center rounded-ap px-4 py-2 text-sm font-semibold", primary ? "bg-ink text-white" : "border border-ink text-ink")}>
      Download .zip
    </a>
  ) : (
    <button type="button" disabled={busy !== null} onClick={() => void buy(item.sku)}
      className={cn("inline-flex justify-center rounded-ap px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50",
        primary ? "bg-brand text-white hover:bg-brand-deep" : "border border-brand text-brand hover:bg-brand hover:text-white")}>
      {busy === item.sku ? "Opening checkout…" : `Buy · ${money(item.priceCents)}`}
    </button>
  );

  const flagship = catalog.find((c) => c.flagship);
  const library = catalog.find((c) => c.kind === "bundle");
  const agents = catalog.filter((c) => c.kind === "agent" && !c.flagship);
  const skills = catalog.filter((c) => c.kind === "skill");
  const ring = (sku: string) => highlight === sku ? "ring-2 ring-brand" : "";

  return (
    <div className="space-y-10">
      <div className="rounded-ap border border-line bg-muted p-4 text-sm text-ink-soft">
        Every download is a zip with an <strong className="text-ink">INSTALL.md</strong> for Claude, Claude Cowork, ChatGPT, Cursor,
        Codex and Grok, plus an MCP config to connect our live tools. Free account required, so you can download again any time.
        Licensed for your own music business; no resale. All-Access members ($9.99/month) download every skill and agent free; the complete library is also $19.99 once, yours to keep.
      </div>
      {message && <p role="status" className="rounded-ap border border-gold/60 bg-gold-soft/50 p-3 text-sm text-ink">{message}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {[flagship, library].filter(Boolean).map((item) => (
          <article key={item!.sku} className={cn("flex flex-col justify-between rounded-ap border border-line bg-card p-6 shadow-ap", ring(item!.sku))}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">{item!.flagship ? "Flagship agent" : "Best value"}</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-ink">{item!.name}</h2>
              <p className="mt-2 text-ink-soft">{item!.blurb}</p>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="font-display text-2xl text-ink">{money(item!.priceCents)}</span>
              {action(item!, true)}
            </div>
          </article>
        ))}
      </div>

      <section>
        <h2 className="font-display text-2xl font-bold text-ink">Agents</h2>
        <p className="text-sm text-ink-soft">Full agent packages: instructions, soul, sub-agents, skills and source.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {agents.map((a) => (
            <article key={a.sku} className={cn("flex flex-col justify-between rounded-ap border border-line bg-card p-4", ring(a.sku))}>
              <div>
                <h3 className="font-semibold text-ink">{a.name}</h3>
                <p className="mt-1 text-sm text-ink-soft">{a.blurb}</p>
              </div>
              <div className="mt-3">{action(a)}</div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold text-ink">Skills</h2>
        <p className="text-sm text-ink-soft">Single skills as Claude plugins and SKILL.md files. Free to run inside Artispreneur.</p>
        <ul className="mt-4 divide-y divide-line rounded-ap border border-line bg-card">
          {(showAllSkills ? skills : skills.slice(0, 8)).map((s) => (
            <li key={s.sku} className={cn("flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between", ring(s.sku))}>
              <div>
                <p className="font-semibold text-ink">{s.name}</p>
                <p className="text-sm text-ink-soft">{s.blurb}</p>
              </div>
              <div className="shrink-0">{action(s)}</div>
            </li>
          ))}
        </ul>
        {skills.length > 8 && !showAllSkills && (
          <button type="button" onClick={() => setShowAllSkills(true)} className="mt-3 text-sm font-semibold text-brand underline">
            Show all {skills.length} skills
          </button>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sell your services                                                  */
/* ------------------------------------------------------------------ */

function Sell() {
  const steps = [
    { title: "Create a free account", body: "Your listing, payouts and orders live in your Artispreneur workspace.", href: "/signup?next=%2Fconnect%2Fdashboard", cta: "Sign up free" },
    { title: "Connect Stripe payouts", body: "Stripe verifies your identity and pays you directly. You keep 90% of every booking.", href: "/connect/dashboard", cta: "Set up payouts" },
    { title: "List your service and rates", body: "Features, beats, session work, mixing, mastering or studio time. Set your price, turnaround and split terms.", href: "/connect/services/new", cta: "Create a listing" },
  ];
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <ol className="space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4 rounded-ap border border-line bg-card p-5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand font-display font-bold text-white">{i + 1}</span>
            <div>
              <h3 className="font-display text-lg font-bold text-ink">{s.title}</h3>
              <p className="mt-1 text-sm text-ink-soft">{s.body}</p>
              <Link href={s.href} className="mt-2 inline-block text-sm font-semibold text-brand underline">{s.cta}</Link>
            </div>
          </li>
        ))}
      </ol>
      <aside className="h-fit rounded-ap border border-line bg-muted p-5 text-sm text-ink-soft">
        <h3 className="font-display text-lg font-bold text-ink">The terms, plainly</h3>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>Buyers pay your listed price through Stripe.</li>
          <li>You receive 90%; Artispreneur keeps 10%.</li>
          <li>You deliver the work and handle revisions directly with the buyer.</li>
          <li>Split terms you set are documented with a split sheet.</li>
        </ul>
      </aside>
    </div>
  );
}
