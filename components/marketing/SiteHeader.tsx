import Link from "next/link";
import Image from "next/image";

const NAV = [
  { label: "Academy", href: "/academy" },
  { label: "Directory", href: "/directory" },
  { label: "Services", href: "/services" },
  { label: "Start ≤$100", href: "/start" },
  { label: "Audit", href: "/audit" },
  { label: "Pricing", href: "/pricing" },
  { label: "Free Package", href: "/free" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/artispreneur-logo.png"
            alt="Artispreneur"
            width={160}
            height={40}
            className="h-10 w-auto"
            priority
          />
          <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint sm:inline">
            Art Means Business.
          </span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ink-soft transition-colors hover:text-brand"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="hidden text-sm font-medium text-ink-soft transition-colors hover:text-brand sm:inline"
          >
            Log in
          </Link>
          <Link
            href="/signup?next=/intake"
            className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Sign up
          </Link>
        </div>
      </div>
      <nav
        className="flex items-center gap-5 overflow-x-auto border-t border-line px-4 py-2 md:hidden"
        aria-label="Mobile"
      >
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap text-sm font-medium text-ink-soft hover:text-brand"
          >
            {item.label}
          </Link>
        ))}
        <Link
          href="/signup?next=/intake"
          className="whitespace-nowrap text-sm font-semibold text-brand"
        >
          Sign up
        </Link>
      </nav>
    </header>
  );
}
