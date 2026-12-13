import Link from "next/link";
import { TAGLINE } from "@/lib/content";
import { CONTACT_EMAIL } from "@/lib/contact";
import { BrandLockup } from "@/components/ui/primitives";
import { SOCIAL_FOLLOW_LINE, SOCIAL_LINKS } from "@/lib/social";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import CookieSettingsLink from "./CookieSettingsLink";

const COLUMNS: Array<{ heading: string; links: Array<{ label: string; href: string }> }> = [
  {
    heading: "Platform",
    links: [
      { label: "Product overview", href: "/product" },
      { label: "Playbooks", href: "/services" },
      { label: "Marketplace", href: "/marketplace" },
      { label: "AI agent team", href: "/agents" },
      { label: "MCP & developers", href: "/developers" },
      { label: "Contract templates", href: "/contracts" },
      { label: "Get Official setup", href: "/official" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    heading: "Solutions",
    links: [
      { label: "Independent artists", href: "/solutions" },
      { label: "Enterprise & labels", href: "/enterprise" },
      { label: "Managers & rosters", href: "/for-managers" },
      { label: "Start your label", href: "/label" },
      { label: "Start under $100", href: "/start" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Resources hub", href: "/resources" },
      { label: "Academy", href: "/academy" },
      { label: "Industry directory", href: "/directory" },
      { label: "Artispreneur Daily", href: "/daily" },
      { label: "Prompt library", href: "/prompts" },
      { label: "Free business package", href: "/free" },
      ...(ARTIST_DIRECTORY_LISTED ? [{ label: "Artists", href: "/artists" }] : []),
    ],
  },
  {
    heading: "Company & Legal",
    links: [
      { label: "About Artispreneur", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Investors", href: "/investors" },
      { label: "News & press", href: "/press" },
      { label: "The Artispreneur Brief", href: "/press/newsletter" },
      { label: "Security & trust", href: "/about#security" },
      { label: "Terms", href: "/legal/terms" },
      { label: "Privacy", href: "/legal/privacy" },
      { label: "Refunds", href: "/legal/refunds" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white text-ink">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.5fr_repeat(4,1fr)] lg:px-8">
        <div>
          <BrandLockup tone="light" size={38} />
          <p className="mt-4 font-display text-xl italic font-semibold leading-[1.1] pb-1 text-brand">
            {TAGLINE}
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-soft">
            The AI operating system for independent artists, producers, managers, and modern music labels.
          </p>
          <p className="mt-5 max-w-xs text-sm font-medium text-ink">{SOCIAL_FOLLOW_LINE}</p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {SOCIAL_LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand hover:underline">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.heading}>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">
              {col.heading}
            </p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="text-sm text-ink-soft transition-colors hover:text-brand"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line bg-muted/40">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} Artispreneur, Inc. {TAGLINE}
          </p>
          <span className="flex items-center gap-4">
            <CookieSettingsLink />
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-ink-soft hover:text-brand">
            {CONTACT_EMAIL}
          </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
