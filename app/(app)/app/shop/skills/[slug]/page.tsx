import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, User } from "@phosphor-icons/react/dist/ssr";
import { getSkill, getSkills } from "@/lib/skills/catalog";
import { getProduct, isFreeSkillProduct } from "@/lib/products";
import { startHref } from "@/lib/shop/agents";
import { SkillIconTile } from "@/components/skills/SkillIcon";
import { PageHeader } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const DESK_LABEL: Record<string, string> = {
  manager: "Manager",
  business: "Business Manager",
  press: "Publicist",
  release: "Release Manager",
  booking: "Booking Agent",
  content: "Content Director",
  outreach: "Outreach Manager",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const skill = getSkill(slug);
  if (!skill) return { title: "Skill not found" };
  return { title: `${skill.name} · The Artist Shop`, description: skill.tagline };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="ap-card p-5 sm:p-6">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-faint">{title}</h2>
      <div className="mt-3 text-sm leading-6 text-ink">{children}</div>
    </section>
  );
}

export default async function SkillDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const skill = getSkill(slug);
  if (!skill) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pt-8 sm:px-6 sm:pt-10">
      <Link href="/app/shop" className="inline-flex items-center gap-1 text-sm text-ink-faint hover:text-ink">
        <ArrowLeft className="size-4" /> Back to the Artist Shop
      </Link>

      <PageHeader
        eyebrow={skill.category}
        title={skill.name}
        description={skill.tagline}
        actions={
          <span className="flex flex-wrap items-center gap-2">
            <ButtonLink href={startHref(skill.slug)} data-testid={`run-${skill.slug}`}>
              Run it
            </ButtonLink>
            {(() => {
              const product = getProduct(skill.slug);
              return product && !isFreeSkillProduct(product) ? (
                <ButtonLink href={`/services/${skill.slug}`} variant="secondary">
                  Buy — {skill.price}
                </ButtonLink>
              ) : null;
            })()}
          </span>
        }
      />

      <div className="flex flex-wrap items-center gap-4 text-sm text-ink-faint">
        <span className="inline-flex items-center gap-1.5">
          <SkillIconTile icon={skill.icon} category={skill.category} /> {skill.category}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-4" /> About {skill.minutes} min with the agent
        </span>
        <span className="inline-flex items-center gap-1.5">
          <User className="size-4" /> Run by your {DESK_LABEL[skill.desk] ?? skill.desk}
        </span>
        <span className="font-semibold text-ink">{skill.price}</span>
      </div>

      <Section title="What you give it">
        <ul className="list-disc space-y-1.5 pl-5">
          {skill.inputs.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Section>

      <Section title="How it works">
        <ol className="list-decimal space-y-1.5 pl-5">
          {skill.steps.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </Section>

      <Section title="What you get">
        <ul className="list-disc space-y-1.5 pl-5">
          {skill.deliverables.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Section>

      {skill.guardrails.length > 0 && (
        <Section title="The fine print">
          <ul className="list-disc space-y-1.5 pl-5">
            {skill.guardrails.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Section>
      )}

      <div className="pb-10">
        <ButtonLink href={startHref(skill.slug)}>Run it</ButtonLink>
      </div>
    </div>
  );
}
