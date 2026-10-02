import Link from "next/link";
import { MARKETPLACE_SKILL_COUNT } from "@/lib/products";
import {
  ArrowRight,
  GraduationCap,
  Robot,
  Storefront,
} from "@phosphor-icons/react/dist/ssr";

interface Pillar {
  title: string;
  blurb: string;
  href: string;
  ctaText: string;
  icon: typeof Robot;
  badge?: string;
}

const PILLARS: Pillar[] = [
  {
    title: "Agent Workspace",
    blurb: "Your AI team for every part of your music business: PR, booking, release rollouts, and legal.",
    href: "/app",
    ctaText: "Open Workspace",
    icon: Robot,
    badge: "AI Powered",
  },
  {
    title: "Academy",
    blurb: "Learn the business. Level up your career with 17 courses and 146 modules across copyright, PROs, and touring.",
    href: "/academy",
    ctaText: "Explore Courses",
    icon: GraduationCap,
    badge: "17 Courses",
  },
  {
    title: "Marketplace",
    blurb: "Premium agents and specialized services for music creators to get contracts, pitches, and EPKs done.",
    href: "/services",
    ctaText: "Browse Skills",
    icon: Storefront,
    badge: `${MARKETPLACE_SKILL_COUNT} Skills`,
  },
];

export function PlatformPillars() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-6 md:grid-cols-3">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <Link
              key={pillar.title}
              href={pillar.href}
              className="group relative flex flex-col justify-between overflow-hidden rounded-ap border border-line bg-card p-6 shadow-ap transition duration-200 hover:-translate-y-1 hover:border-brand/60 hover:shadow-lg"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-brand group-hover:bg-brand/10 transition-colors">
                    <Icon className="h-6 w-6" />
                  </div>
                  {pillar.badge && (
                    <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                      {pillar.badge}
                    </span>
                  )}
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-ink group-hover:text-brand transition-colors">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {pillar.blurb}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
                <span>{pillar.ctaText}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
