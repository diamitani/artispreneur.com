import Link from "next/link";
import { TAGLINE } from "@/lib/content";
import { CONTACT_EMAIL } from "@/lib/contact";
import { BrandLockup } from "@/components/ui/primitives";
import { NewsletterSignup } from "@/components/marketing/NewsletterSignup";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";

const COLUMNS: Array<{ heading: string; links: Array<{ label: string; href: string }> }> = [
  {
    heading: "Platform",
    links: [
      { label: "Your AI artist manager", href: "/agents" },
      { label: "Music catalog", href: "/catalog" },
      { label: "Tools", href: "/services" },
      { label: "Contract templates", href: "/contracts" },
      { label: "Pricing", href: "/pricing" },
      { label: "For managers & labels", href: "/for-managers" },
      { label: "For developers", href: "/developers" },
    ],
  },
  {
    heading: "Learn",
    links: [
      { label: "Academy", href: "/academy" },
      { label: "Free business package", href: "/free" },
      { label: "Get a free AI key", href: "/free-ai-key" },
      { label: "Start your label", href: "/label" },
      { label: "Business audit", href: "/audit" },
      { label: "Start for under $100", href: "/start" },
    ],
  },
  {
    heading: "Connect",
    links: [
      { label: "The Artist Shop", href: "/artist-shop" },
      { label: "Hire music pros", href: "/marketplace" },
      { label: "Agents & tools to download", href: "/marketplace?tab=downloads" },
      { label: "Industry directory", href: "/directory" },
      { label: "Playbuild playlists", href: "/playbuild" },
      { label: "Press", href: "/press" },
      ...(ARTIST_DIRECTORY_LISTED ? [{ label: "Artists", href: "/artists" }] : []),
      { label: "Contact", href: `mailto:${CONTACT_EMAIL}` },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Terms", href: "/legal/terms" },
      { label: "Privacy", href: "/legal/privacy" },
      { label: "Refunds", href: "/legal/refunds" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-[#141414] text-[#d9d4c9]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div>
          <BrandLockup tone="dark" size={40} />
          <p className="mt-4 font-display text-2xl italic text-gold">{TAGLINE}</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#b9b3a6]">
            Your music business operating system. Your AI artist manager, team, tools and knowledge, connected.
          </p>
          <div className="mt-6">
            <NewsletterSignup />
          </div>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.heading}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8f897c]">{col.heading}</p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-[#d9d4c9] transition-colors hover:text-gold">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[rgba(255,255,255,0.08)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-[#8f897c] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Artispreneur, Inc. {TAGLINE}</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-gold">
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>
    </footer>
  );
}
