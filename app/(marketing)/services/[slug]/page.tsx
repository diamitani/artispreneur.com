import Link from "next/link";
import { notFound } from "next/navigation";
import { getService, getServiceSlugs, getCourse } from "@/lib/content";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CourseCard } from "@/components/marketing/CourseCard";

export function generateStaticParams() {
  return getServiceSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}) {
  const service = getService(params.slug);
  if (!service) return { title: "Service not found" };
  return {
    title: service.name,
    description: service.blurb,
  };
}

export default function ServiceDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const service = getService(params.slug);
  if (!service) notFound();

  const linkedCourse = service.courseSlug ? getCourse(service.courseSlug) : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        {service.department} · {service.pricingLabel}
      </p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        {service.name}
      </h1>
      <p className="mt-4 max-w-2xl text-xl leading-relaxed text-ink-soft">
        {service.blurb}
      </p>

      {/* The three actions */}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/app"
          className="rounded-ap bg-ink px-6 py-3 font-semibold text-bg transition-colors hover:bg-brand"
        >
          Use now
        </Link>
        <Link
          href="/app"
          className="rounded-ap border border-brand px-6 py-3 font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
        >
          Save to workspace
        </Link>
      </div>

      <div className="mt-14 grid gap-10 md:grid-cols-2">
        <div className="rounded-ap border border-line bg-card p-8 shadow-ap">
          <h2 className="font-display text-2xl font-bold text-ink">What it does</h2>
          <ul className="mt-4 space-y-3 text-ink-soft">
            {service.whatItDoes.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="font-bold text-brand">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-ap border border-line bg-card p-8 shadow-ap">
          <h2 className="font-display text-2xl font-bold text-ink">How it works</h2>
          <ol className="mt-4 space-y-4">
            {service.howItWorks.map((step, i) => (
              <li key={step} className="flex gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">
                  {i + 1}
                </span>
                <span className="pt-1 text-ink-soft">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Linked academy course */}
      {linkedCourse && (
        <section className="mt-16">
          <SectionHeading
            eyebrow="Learn it first"
            title="The Academy course behind this service"
            sub="Learn the game, then let the service do the busywork."
            className="mb-6"
          />
          <div className="max-w-md">
            <CourseCard course={linkedCourse} />
          </div>
        </section>
      )}

      <Link
        href="/services"
        className="mt-12 inline-block font-semibold text-brand hover:underline"
      >
        ← All services
      </Link>
    </div>
  );
}
