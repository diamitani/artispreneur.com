import Link from "next/link";
import type { Metadata } from "next";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = {
  title: "For managers & labels",
  description:
    "Draft-first label workflows for a single operator. Multi-artist context, roles and shared roster analytics are planned.",
};

const POINTS = [
  {
    title: "Single-operator draft workflows",
    body: "Use the label prompts to prepare rollout plans, pitches and checklists. Confirm the artist facts before each run; a roster selector and separate artist/release contexts are not built yet.",
  },
  {
    title: "Everything the artist needs, ready to use",
    body: "Press kits, split sheets, pitches, registration steps, the Academy and the industry contact directory are all included, the same tools independent artists use.",
  },
  {
    title: "Roster features are planned",
    body: "Team seats, multi-artist context and consolidated analytics are planned. Label is not available for purchase until these features are built and tested.",
  },
];

export default function ForManagersPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading
        eyebrow="Managers & labels"
        title="Handle the business side for every artist you manage."
        sub="Start with draft-first prompts for label work. Multi-artist context and team sharing are planned, not current capabilities."
        className="mb-10"
      />

      <ul className="space-y-4">
        {POINTS.map((p) => (
          <li key={p.title} className="rounded-ap border border-line bg-card p-6 shadow-ap">
            <h2 className="font-display text-xl font-bold text-ink">{p.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-12 rounded-ap bg-brand p-8 text-center sm:p-10">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Managing more than a couple of artists?</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/90">
          Tell us what your label workflow needs. Team seats and roster access are not available yet.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Label plan: managing multiple artists")}`}
            className="rounded-ap bg-white px-6 py-3 font-semibold text-brand shadow-ap transition-transform hover:-translate-y-0.5"
          >
            Email us
          </a>
          <Link
            href="/pricing"
            className="rounded-ap border border-white/40 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
          >
            See current access
          </Link>
        </div>
      </div>
    </div>
  );
}
