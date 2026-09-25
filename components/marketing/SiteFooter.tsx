import Link from "next/link";
import Image from "next/image";
import { TAGLINE } from "@/lib/content";
import { CONTACT_EMAIL } from "@/lib/contact";

const COLUMNS: Array<{ heading: string; links: Array<{ label: string; href: string }> }> = [
  {
    heading: "Learn",
    links: [
      { label: "Academy", href: "/academy" },
      { label: "Start ≤$100", href: "/start" },
      { label: "First Session", href: "/first-session" },
      { label: "Business Audit", href: "/audit" },
      { label: "Free Package", href: "/free" },
    ],
  },
  {
    heading: "Connect",
    links: [
      { label: "Industry Directory", href: "/directory" },
      { label: "Pricing & Plans", href: "/pricing" },
      { label: "Contact", href: `mailto:${CONTACT_EMAIL}` },
    ],
  },
  {
    heading: "Build",
    links: [
      { label: "Services", href: "/services" },
      { label: "Pricing", href: "/pricing" },
      { label: "Sign up", href: "/signup" },
      { label: "For managers & labels", href: "/for-managers" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-elevated">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Image
            src="/artispreneur-logo.png"
            alt="Artispreneur"
            width={160}
            height={40}
            className="h-10 w-auto"
          />
          <p className="mt-2 font-display text-lg italic text-brand">{TAGLINE}</p>
          <p className="mt-4 max-w-sm text-sm text-ink-soft">
            The academy + toolkit for independent artists who run their career
            like a business. Learn it in the Academy. Find who in the Directory.
            Automate it in Services.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.heading}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
              {col.heading}
            </p>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="text-sm text-ink-soft hover:text-brand"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 Artispreneur. {TAGLINE}</p>
          <p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-brand">
              {CONTACT_EMAIL}
            </a>
            {" · "}
            Built for independent artists who mean business.
          </p>
        </div>
      </div>
    </footer>
  );
}
