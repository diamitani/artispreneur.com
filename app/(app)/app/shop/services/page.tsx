import type { Metadata } from "next";
import HumanServicesStub from "@/components/directory/HumanServicesStub";
import RequestSkillForm from "@/components/skills/RequestSkillForm";

export const metadata: Metadata = {
  title: "Services · The Artist Shop",
  description: "Book a human expert for what agents can't do, or request a new skill.",
};

/** The Artist Shop → Services, inside the app shell so the sidebar stays put. */
export default function AppServicesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">The Artist Shop</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">Services</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        A human expert for what agents can&apos;t do. Pick the help you need and we&apos;ll reach out when a slot opens.
      </p>
      <HumanServicesStub />
      <div className="mt-10">
        <RequestSkillForm />
      </div>
    </div>
  );
}
