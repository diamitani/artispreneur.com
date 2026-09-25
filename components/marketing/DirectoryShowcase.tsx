import Link from "next/link";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { getDirectoryListings } from "@/lib/content";

const DIRECTORY_TOTAL = "41,810";

/** Hand-picked premium sample cards from the public sample set (AP-QW-1). */
const SHOWCASE_NAMES = [
  "Trap Nation",
  "1883 Magazine",
  "Indiemono Playlists",
  "Popyoularity",
  "Consumers Union - Elena Falcone",
  "Consumers Union - Ernie Sprance",
] as const;

function categoryAccent(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("venue")) return "bg-violet-100 text-violet-900";
  if (c.includes("radio")) return "bg-amber-100 text-amber-900";
  if (c.includes("playlist")) return "bg-emerald-100 text-emerald-900";
  if (c.includes("blog") || c.includes("magazine")) return "bg-orange-100 text-orange-900";
  if (c.includes("podcast")) return "bg-rose-100 text-rose-900";
  if (c.includes("review")) return "bg-teal-100 text-teal-900";
  return "bg-brand/10 text-brand";
}

export function DirectoryShowcase() {
  const all = getDirectoryListings();
  const byName = new Map(all.map((l) => [l.name, l]));
  const cards = SHOWCASE_NAMES.map((n) => byName.get(n)).filter(
    (l): l is NonNullable<typeof l> => Boolean(l),
  );
  const display =
    cards.length >= 4
      ? cards.slice(0, 6)
      : all.filter((l) => l.city && l.state).slice(0, 6);

  return (
    <section className="border-b border-line bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading
          eyebrow="Industry directory"
          title="One of the largest music-industry contact graphs an independent artist can search."
          sub={`${DIRECTORY_TOTAL}+ venues, studios, curators, press, radio, and blogs — searchable like a data platform. Sample entries below; the full graph lives on /directory.`}
          align="center"
          className="mb-10"
        />

        <div className="mb-8 flex flex-wrap items-center justify-center gap-3 text-sm">
          {[
            `${DIRECTORY_TOTAL}+ listings`,
            "Venues · studios · curators · press",
            "Contacts unlock in Workspace",
          ].map((s) => (
            <span
              key={s}
              className="rounded-full border border-line bg-card px-3 py-1.5 font-medium text-ink-soft shadow-sm"
            >
              {s}
            </span>
          ))}
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {display.map((l) => (
            <li key={l.name}>
              <Link
                href="/directory"
                className="flex h-full flex-col rounded-ap border border-line bg-card p-5 shadow-ap transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg"
              >
                <span
                  className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${categoryAccent(l.category)}`}
                >
                  {l.category}
                </span>
                <span className="mt-3 font-display text-lg font-bold leading-snug text-ink">
                  {l.name}
                </span>
                <span className="mt-1 text-sm text-ink-soft">
                  {[l.city, l.state].filter(Boolean).join(", ")}
                </span>
                {l.description ? (
                  <span className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-faint">
                    {l.description}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/directory"
            className="rounded-ap bg-brand px-6 py-3 font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            Search {DIRECTORY_TOTAL}+ listings →
          </Link>
          <Link
            href="/signup?next=/directory"
            className="rounded-ap border border-line bg-card px-6 py-3 font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
          >
            Sign up to unlock contacts
          </Link>
        </div>
      </div>
    </section>
  );
}
