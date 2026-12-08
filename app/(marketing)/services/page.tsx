import Link from "next/link";
import { ArrowRight, DownloadSimple, Lightning, Robot, Stack } from "@phosphor-icons/react/dist/ssr";
import SkillShop, { type ShopSkill } from "@/components/skills/SkillShop";
import { getSkillCategories } from "@/lib/skills/catalog";
import { getFlagshipSkills, getLabSkills } from "@/lib/skills/flagship";
import { PROMPT_COUNT } from "@/lib/prompts";
import { DESKS, DESK_KINDS } from "@/lib/desks/config";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Artist Shop · Every playbook for your music business",
  description:
    "48+ specialized music business playbooks: EIN, LLC, PRO registration, EPKs, bios, release plans, PR, booking, and budgets. Free for signed-in members.",
  path: "/services",
});

const WAYS = [
  {
    icon: Lightning,
    title: "Run it free",
    body: "Every playbook except the EPK Builder is free for signed-in members. Artie runs it with you and saves the finished deliverable to your Artist Vault.",
    foot: "Free · for members",
  },
  {
    icon: Robot,
    title: "Add it to your agent",
    body: "All-Access unlocks all 7 team agents, 5x token capacity, directory CSV export, and the full Academy.",
    foot: "$20/month · cancel anytime",
  },
  {
    icon: DownloadSimple,
    title: "Take it with you",
    body: "Own a playbook in Workspace, then take a download you can use with whatever AI you already have.",
    foot: "Portable SKILL.md",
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
  const all = [...getFlagshipSkills(), ...getLabSkills()];
  const shop = all.map((s) => toShop(s));

  return (
    <div className="bg-white text-ink">
      <section className="relative overflow-hidden border-b border-line bg-white">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(700px 300px at 85% -10%, rgb(192 39 45 / 0.08), transparent 70%), radial-gradient(500px 260px at 0% 110%, rgb(245 193 0 / 0.12), transparent 70%)",
          }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-14 sm:px-6 sm:pt-20 lg:px-8">
          <p className="ap-eyebrow">The Artist Shop</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-[1.06] tracking-tight text-ink sm:text-6xl">
            Start the business. Ship the music.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
            {all.length} music business playbooks for every part of your music business. Each one opens in the right Workspace team and saves finished work to your Artist Vault. Plus{" "}
            <Link href="/prompts" className="font-semibold text-brand hover:underline">
              {PROMPT_COUNT} ready-to-use prompts
            </Link>
            .
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/signup?next=/app/rostr"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
            >
              Run playbooks free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/#pricing"
              className="inline-flex h-11 items-center rounded-full border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-ink/40"
            >
              Compare plans
            </Link>
          </div>

          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
            {[
              [String(all.length), "playbooks"],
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

      <section className="border-b border-line bg-muted/30">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
          {WAYS.map((w, i) => (
            <div key={w.title} className="rounded-2xl border border-line bg-white p-6 shadow-ap">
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

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8" aria-label="All playbooks">
        <SkillShop skills={shop} />
      </section>

      <section className="border-y border-line bg-parchment">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-ink">How it works</p>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              One agent. Every skill. The right team every time.
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-ink-soft">
              Artie routes each skill to the specialist team that owns it: Press, Release, Booking, Outreach, Content, Business, or Home Base.
            </p>
            <Link
              href="/app/rostr"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep"
            >
              <Stack className="h-4 w-4" aria-hidden /> Open Artispreneur Console
            </Link>
          </div>
          <div className="rounded-2xl border border-line bg-white p-6 shadow-ap" aria-hidden>
            <div className="mx-auto w-fit rounded-full bg-brand px-4 py-2 text-xs font-bold text-white">
              Artie &amp; artist workspace
            </div>
            <div className="mx-auto h-6 w-px bg-line" />
            <div className="grid grid-cols-3 gap-2">
              {DESK_KINDS.map((k) => (
                <div key={k} className="rounded-xl border border-line bg-muted/40 px-2 py-2 text-center text-xs font-semibold text-ink">
                  {DESKS[k].name.replace(" Team", "")}
                  <span className="mt-0.5 block text-[10px] font-normal text-ink-faint">
                    {all.filter((s) => s.desk === k).length} skills
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
