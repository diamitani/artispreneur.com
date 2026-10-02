import Link from "next/link";
import PromptLibrary from "@/components/prompts/PromptLibrary";
import { PROMPTS, PROMPT_COUNT, getPromptCategories } from "@/lib/prompts";
import { MARKETPLACE_SKILL_COUNT } from "@/lib/products";

export const metadata = {
  title: `Prompt Library — ${PROMPT_COUNT} prompts for independent artists`,
  description:
    "Ready-to-use AI prompts for every part of an independent music career: brand, songwriting, release, distribution, PR, booking, fan growth, royalties, finance, sync and more. Run them with Artie or copy them anywhere.",
};

export default function PromptsPage() {
  const categories = getPromptCategories();

  return (
    <div>
      <section className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-14 sm:px-6 sm:pt-20">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">Prompt Library</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            The right question for every part of your career.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            {PROMPT_COUNT} prompts across {categories.length} categories, written for independent artists. Run one with
            Artie and it fills in your details from your artist profile, or copy it into any AI tool. Need the finished
            deliverable, saved to your workspace? Use one of our{" "}
            <Link href="/services" className="font-semibold text-brand hover:underline">{MARKETPLACE_SKILL_COUNT} skills</Link>.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <PromptLibrary prompts={PROMPTS} categories={categories} />
      </section>
    </div>
  );
}
