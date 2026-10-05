import Link from "next/link";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/marketing/SectionHeading";

export const metadata: Metadata = {
  title: "For managers & labels",
  description:
    "Artispreneur Workspace for managers and labels — a kanban-style roster board to run multiple artists. Sign up to set up your Workspace.",
};

const POINTS = [
  {
    title: "Same Workspace concept — multi-artist UI",
    body: "Artists get seven teams with agents. Managers and labels get the same underlying Workspace, surfaced as a roster you can run like a project board — not a single-artist chat.",
  },
  {
    title: "Kanban / project-manager surface",
    body: "Columns and cards for each artist’s pipeline: Intake → active teams → deliverables in Library. Move work across the roster the way you already run projects — tasks, owners, and status at a glance.",
  },
  {
    title: "Start now; roster board ships next",
    body: "Today: sign up, set up a Workspace, run teams for the artists you manage. Label pricing ($99/mo per artist seat) is on /pricing. Full multi-artist roster kanban / PM UI is a follow-up (alongside artist ops boards in AP-A1) — this page is the honest setup entry, not a fake board.",
  },
];

export default function ForManagersPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading
        eyebrow="Managers & labels"
        title="Run a roster like a project board."
        sub="Artispreneur Workspace for managers and labels: multiple artists, one place, kanban-style pipeline — teams and agents under the hood, project-manager UX on top."
        className="mb-10"
      />

      <ul className="space-y-4">
        {POINTS.map((p) => (
          <li
            key={p.title}
            className="rounded-ap border border-line bg-card p-6 shadow-ap"
          >
            <h2 className="font-display text-xl font-bold text-ink">{p.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-12 rounded-ap bg-brand p-8 text-center sm:p-10">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
          Set up your Workspace
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-white/90">
          Create an account and open teams for the first artist. The roster
          kanban / PM board is the next build — start with signup so you&apos;re
          ready when it lands.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup?next=/app/desks"
            className="rounded-ap bg-white px-6 py-3 font-semibold text-brand shadow-ap transition-transform hover:-translate-y-0.5"
          >
            Sign up & set up Workspace →
          </Link>
          <Link
            href="/pricing"
            className="rounded-ap border border-white/40 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
          >
            See Label pricing
          </Link>
        </div>
      </div>
    </div>
  );
}
