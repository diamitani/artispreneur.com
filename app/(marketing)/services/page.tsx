import Link from "next/link";
import { DownloadSimple, Lightning, Robot, Stack } from "@phosphor-icons/react/dist/ssr";
import SkillShop, { type ShopSkill } from "@/components/skills/SkillShop";
import { getSkillCategories } from "@/lib/skills/catalog";
import { getFlagshipSkills, getLabSkills } from "@/lib/skills/flagship";
import { PROMPT_COUNT } from "@/lib/prompts";
import { DESKS, DESK_KINDS } from "@/lib/desks/config";

export const metadata = {
  title: "Artist Shop — every tool for your music business",
  description:
    "Every tool an independent artist needs: EIN, LLC, PRO registration, EPKs, bios, release plans, PR, booking, budgets and more — plus a library of ready-to-use prompts. Run them free in your Artispreneur Workspace.",
};

const WAYS = [
  {
    icon: Lightning,
    title: "Run it free",
    body: "Every tool is free for signed-in members. The agent runs it with you in the right team and the finished deliverable lands in your Artist Vault.",
    foot: "Free · for members",
  },
  {
    icon: Robot,
    title: "Add it to your agent",
    body: "All-Access adds your full 7-agent AI team, 5× token capacity, directory CSV export, and the full Academy — one agent that knows your whole career and grows with it.",
    foot: "$20/month · billed monthly",
  },
  {
    icon: DownloadSimple,
    title: "Take it with you",
    body: "Own a tool in Workspace, then download its SKILL.md plugin for Claude Code or paste it into other AI tools — Workspace remains the home for running work.",
    foot: "Free for members",
  },
];

function toShop(s: ReturnType<typeof getFlagshipSkills>[number], lab?: boolean): ShopSkill {
  return {
    slug: s.slug,
    name: s.name,
    category: s.category,
    tagline: s.tagline,
    blurb: s.blurb,
    price: s.price,
    icon: s.icon,
    minutes: s.minutes,
    deliverableCount: s.deliverables.length,
    lab,
  };
}

export default function ArtistShop() {
  // Featured (flagship) skills lead; every other skill follows. All are runnable.
  const all = [...getFlagshipSkills(), ...getLabSkills()];
  const shop = all.map((s) => toShop(s));

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(700px 300px at 85% -10%, rgb(192 39 45 / 0.10), transparent 70%), radial-gradient(500px 260px at 0% 110%, rgb(217 119 6 / 0.10), transparent 70%)",
          }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-14 sm:px-6 sm:pt-20">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">The Artist Shop</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Start the business. Ship the music.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft sm:text-xl">
            {all.length} tools for every part of your music business — EIN, LLC, PRO, EPK, bio, release plan, PR,
            booking, budgets, and more. Each one opens in the right Workspace team agent, and the result is saved to
            your Artist Vault. Plus <Link href="/prompts" className="font-semibold text-brand hover:underline">{PROMPT_COUNT} ready-to-use prompts</Link>.
          </p>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
            {[
              [String(all.length), "tools"],
              [String(getSkillCategories().length), "categories"],
              [String(PROMPT_COUNT), "prompts"],
              ["Free", "for members"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd>
                  <span className="font-display text-3xl font-bold tabular-nums text-ink">{v}</span>
                  <span className="ml-2 text-sm text-ink-faint">{l}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-b border-line bg-muted/60">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-10 sm:px-6 md:grid-cols-3">
          {WAYS.map((w, i) => (
            <div key={w.title} className="rounded-2xl border border-line bg-card p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <w.icon className="h-5 w-5" weight="duotone" aria-hidden />
                </span>
                <span className="text-xs font-bold tracking-[0.2em] text-ink-faint">0{i + 1}</span>
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-ink">{w.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{w.body}</p>
              <p className="mt-3 text-xs font-semibold text-ink">{w.foot}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6" aria-label="All tools">
        <SkillShop skills={shop} />
      </section>

      <section className="border-y border-line bg-ink text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-ink">How it works</p>
            <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
              One agent. Every tool. The right team every time.
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-white/70">
              Your Manager routes each tool to the agent on your team that owns it: Publicist, Release Manager,
              Booking Agent, Outreach Manager, Content Director or Business Manager. Workspace is your AI agent team
              plus Library: where the business actually runs.
            </p>
            <Link
              href="/app/desks"
              className="mt-7 inline-flex items-center gap-2 rounded-ap bg-white px-5 py-3 font-semibold text-ink transition hover:bg-gold-soft"
            >
              <Stack className="h-5 w-5" aria-hidden /> Open your teams
            </Link>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6" aria-hidden>
            <div className="mx-auto w-fit rounded-xl bg-brand px-4 py-2 text-sm font-bold">Your agent</div>
            <div className="mx-auto h-6 w-px bg-white/20" />
            <div className="grid grid-cols-3 gap-2">
              {DESK_KINDS.map((k) => (
                <div key={k} className="rounded-lg border border-white/10 bg-white/[0.06] px-2 py-2 text-center text-xs font-semibold">
                  {DESKS[k].name}
                  <span className="mt-0.5 block text-[10px] font-normal text-white/50">
                    {all.filter((s) => s.desk === k).length} tools
                  </span>
                </div>
              ))}
            </div>
            <div className="mx-auto h-6 w-px bg-white/20" />
            <div className="flex flex-wrap justify-center gap-1.5">
              {getFlagshipSkills().map((s) => (
                <span key={s.slug} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/80">
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              name: "Tools",
              price: "Free",
              note: "Every tool and every prompt, free for signed-in members. Keep the deliverable and the plugin.",
              cta: "Browse prompts",
              href: "/prompts",
            },
            {
              name: "All-Access",
              price: "$20/month",
              note: `Your full 7-agent AI team, 5× token capacity, directory CSV export, and the full Academy, plus every tool free for members. Free includes 20 assistant messages/day on free models. Bring your own free AI key for unlimited.`,
              cta: "Go All-Access",
              href: "/pricing",
              featured: true,
            },
            {
              name: "Label",
              price: "$25/seat/mo",
              note: "Planned and waitlist only, not available for purchase. For labels and managers: a multi-artist roster, team seats, and consolidated royalty analytics are planned.",
              cta: "Join the waitlist",
              href: "/for-managers",
            },
          ].map((p) => (
            <div
              key={p.name}
              className={
                p.featured
                  ? "rounded-2xl border-2 border-brand bg-card p-6 shadow-ap"
                  : "rounded-2xl border border-line bg-card p-6 shadow-sm"
              }
            >
              <p className="text-sm font-semibold text-ink-soft">{p.name}</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{p.price}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.note}</p>
              <Link
                href={p.href}
                className={
                  p.featured
                    ? "mt-5 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep hover:text-white"
                    : "mt-5 inline-block rounded-ap border border-line px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-ink/30"
                }
              >
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
