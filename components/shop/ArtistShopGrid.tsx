/**
 * The Artist Shop card grid: one card per agent (free basics + paid agents
 * tied to the plans) and the featured royalties skills. Server component;
 * used on the public /artist-shop page and in-app /app/shop.
 */
import Link from "next/link";
import {
  CalendarBlank, ChartLineUp, Coins, Handshake, IdentificationCard, Megaphone, Microphone, Newspaper, Robot, VinylRecord,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { CORE_SKILLS, SHOP_AGENTS, TIER_LABEL, canStart, shopAgent, skillTitle, startHref, type ShopAgent } from "@/lib/shop/agents";
import { getSkill } from "@/lib/skills/catalog";
import type { Tier } from "@/lib/tiers";

const ICONS: Record<ShopAgent["icon"], Icon> = {
  microphone: Microphone, id: IdentificationCard, vinyl: VinylRecord, newspaper: Newspaper, coins: Coins,
  chart: ChartLineUp, calendar: CalendarBlank, megaphone: Megaphone, handshake: Handshake, robot: Robot,
};

function TierBadge({ tier }: { tier: ShopAgent["tier"] }) {
  const tone = tier === "free" ? "bg-success/10 text-success" : "bg-gold-soft text-gold-ink";
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${tone}`}>{TIER_LABEL[tier]}</span>;
}

function StartButtons({ agent, slug, userTier }: { agent: ShopAgent; slug: string; userTier: Tier | null }) {
  const allowed = userTier ? canStart(agent, userTier) : agent.tier === "free";
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {allowed ? (
        <Link href={startHref(slug)} className="inline-flex items-center rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep" data-testid={`start-${agent.id}`}>
          {agent.tier === "free" ? "Start free" : "Start"}
        </Link>
      ) : (
        <>
          <Link href="/pricing" className="inline-flex items-center rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep">
            Get {agent.tier === "pro" ? "Pro" : "All-Access"}
          </Link>
          <Link href={startHref(slug)} className="inline-flex items-center rounded-ap border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand">
            Try a free preview
          </Link>
        </>
      )}
    </div>
  );
}

export default function ArtistShopGrid({ userTier = null, showCoreSkills = true }: { userTier?: Tier | null; showCoreSkills?: boolean }) {
  const free = SHOP_AGENTS.filter((a) => a.tier === "free");
  const paid = SHOP_AGENTS.filter((a) => a.tier !== "free");
  return (
    <div className="space-y-10">
      {showCoreSkills && (
        <section aria-labelledby="core-skills">
          <h2 id="core-skills" className="font-display text-2xl font-bold text-ink">Get paid for your songs</h2>
          <p className="mt-1 text-sm text-ink-soft">The three jobs every artist needs done. Your tax ID stays in a secure vault and nothing is filed until you confirm.</p>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {CORE_SKILLS.map((c) => {
              const agent = shopAgent(c.agentId)!;
              return (
                <li key={c.slug} className="ap-card flex flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Coins className="h-6 w-6 text-brand" weight="duotone" aria-hidden />
                    <TierBadge tier={agent.tier} />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-ink">{c.title}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{c.description}</p>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">What you get</p>
                  <ul className="mt-1 flex-1 list-disc space-y-0.5 pl-5 text-sm text-ink">{c.whatYouGet.map((w) => <li key={w}>{w}</li>)}</ul>
                  <p className="mt-3 text-xs text-ink-soft">Runs on: {agent.name}</p>
                  <StartButtons agent={agent} slug={c.slug} userTier={userTier} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {[{ title: "Free agents", sub: "The basics every artist needs. Free with an account.", list: free }, { title: "Agents with All-Access", sub: "Your full AI agent team. Included with All-Access ($20/mo); Pro ($200/mo) adds 20x capacity and priority.", list: paid }].map((group) => (
        <section key={group.title} aria-label={group.title}>
          <h2 className="font-display text-2xl font-bold text-ink">{group.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">{group.sub}</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.list.map((a) => {
              const I = ICONS[a.icon];
              return (
                <li key={a.id} className="ap-card flex flex-col p-5" data-agent={a.id}>
                  <div className="flex items-center justify-between gap-2">
                    <I className="h-6 w-6 text-brand" weight="duotone" aria-hidden />
                    <TierBadge tier={a.tier} />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-ink">{a.name}</h3>
                  <p className="text-sm font-semibold text-ink-soft">{a.role}</p>
                  <p className="mt-2 text-sm text-ink-soft">{a.description}</p>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">What you get</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink">{a.whatYouGet.map((w) => <li key={w}>{w}</li>)}</ul>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">Skills</p>
                  <ul className="mt-1 flex flex-1 flex-wrap content-start gap-1.5">
                    {a.skills.map((s) => {
                      const inLibrary = Boolean(getSkill(s.slug));
                      return (
                        <li key={s.slug}><Link href={inLibrary ? `/app/shop/skills/${s.slug}` : startHref(s.slug)} className="rounded-full border border-line px-2 py-0.5 text-xs text-ink hover:border-brand">{skillTitle(s)}</Link></li>
                      );
                    })}
                  </ul>
                  <StartButtons agent={a} slug={a.startSkill} userTier={userTier} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
