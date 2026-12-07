import { FirstMoveLink } from "@/components/first-session/FirstMoveLink";
import { ArrowRight, Buildings, Files, Newspaper, Rocket } from "@phosphor-icons/react/dist/ssr";
import { getFirstSessionJobs, type FirstSessionJob } from "@/lib/skills/first-session";

const ICONS: Record<FirstSessionJob["id"], typeof Buildings> = {
  start: Buildings,
  run: Newspaper,
  grow: Rocket,
};

export default function FirstSessionChooser({
  compact = false,
}: {
  /** Tighter layout when embedded under Intake roadmap. */
  compact?: boolean;
}) {
  const jobs = getFirstSessionJobs();

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      {jobs.map((job) => {
        const Icon = ICONS[job.id];
        return (
          <article
            key={job.id}
            className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6"
          >
            <div className="flex flex-wrap items-start gap-4">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ap bg-brand/10 text-brand"
                aria-hidden
              >
                <Icon className="h-5 w-5" weight="duotone" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="font-display text-xl font-bold text-ink">{job.title}</h2>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{job.blurb}</p>
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <Files className="h-4 w-4 text-brand" aria-hidden />
                    <span>
                      <span className="font-semibold text-ink">Explore:</span> {job.artifact}
                    </span>
                  </span>
                </p>
                <FirstMoveLink
                  href={job.href}
                  job={job.id}
                  source="first_session"
                  className="mt-4 inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </FirstMoveLink>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
