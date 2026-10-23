import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AnswerBlock,
  Breadcrumbs,
  EntitySchema,
} from "@/components/content/blocks";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import {
  categorySlug,
  getBlogCategories,
  getPostsByCategory,
} from "@/lib/blog/posts";
import { pageMetadata } from "@/lib/seo/site";

const CATEGORY_ANSWERS: Record<string, string> = {
  Promotion:
    "Promotion guides on the Artispreneur Blog cover the working systems behind getting covered and heard: pitching blogs and playlists, building campaigns around a release, and following up like a professional. Each guide is written from the Academy curriculum and links to the service or tool that runs the system with you.",
  Publishing:
    "Publishing guides on the Artispreneur Blog cover the paperwork that decides whether your music pays you: split sheets, PRO registration, and catalog hygiene. These are the unglamorous documents your royalties depend on, explained in plain language and linked to the tools that draft and check them for you.",
  Research:
    "Research on the Artispreneur Blog comes from The State of Independence, our quarterly report on independent artists in the music industry. Every figure carries a source and a date, and the findings feed the tools and guidance across Artispreneur. Start here for the data behind the advice.",
};

export function generateStaticParams() {
  return getBlogCategories().map((c) => ({ category: categorySlug(c) }));
}

function resolveCategory(slug: string): string | undefined {
  return getBlogCategories().find((c) => categorySlug(c) === slug);
}

export function generateMetadata({
  params,
}: {
  params: { category: string };
}) {
  const category = resolveCategory(params.category);
  if (!category) return { title: "Category not found" };
  return pageMetadata({
    title: `${category} Guides | Artispreneur Blog`,
    description:
      CATEGORY_ANSWERS[category] ??
      `Guides in ${category} from the Artispreneur Blog, written for independent artists.`,
    path: `/blog/category/${params.category}`,
  });
}

export default function BlogCategoryPage({
  params,
}: {
  params: { category: string };
}) {
  const category = resolveCategory(params.category);
  if (!category) notFound();
  const posts = getPostsByCategory(category);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <Breadcrumbs
        items={[
          { name: "Blog", path: "/blog" },
          { name: category, path: `/blog/category/${params.category}` },
        ]}
      />
      <h1 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        {category}
      </h1>
      <div className="mt-6">
        <AnswerBlock>
          {CATEGORY_ANSWERS[category] ??
            `Guides in ${category} from the Artispreneur Blog, written for independent artists.`}
        </AnswerBlock>
      </div>
      <ul className="mt-10 space-y-6">
        {posts.map((p) => (
          <li
            key={p.slug}
            className="rounded-ap border border-line bg-elevated p-6 shadow-ap"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              {p.date}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              <Link href={`/blog/${p.slug}`} className="hover:text-brand">
                {p.title}
              </Link>
            </h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{p.description}</p>
          </li>
        ))}
      </ul>
      <NewsletterBlock />
    </div>
  );
}
