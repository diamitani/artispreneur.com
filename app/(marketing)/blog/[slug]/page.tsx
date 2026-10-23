import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { AdSlot } from "@/components/content/AdSlot";
import {
  AnswerBlock,
  Breadcrumbs,
  EntitySchema,
  MoneyCta,
} from "@/components/content/blocks";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import {
  BLOG_POSTS,
  categorySlug,
  getBlogPost,
  relatedPosts,
  type BlogBlock,
} from "@/lib/blog/posts";
import { absoluteUrl, pageMetadata, SITE_URL } from "@/lib/seo/site";

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const post = getBlogPost(params.slug);
  if (!post) return { title: "Article not found" };
  return pageMetadata({
    title: `${post.title} | Artispreneur Blog`,
    description: post.description,
    path: `/blog/${post.slug}`,
    type: "article",
    publishedTime: post.date,
    modifiedTime: post.date,
  });
}

function Block({ block }: { block: BlogBlock }) {
  if (block.type === "h2")
    return (
      <h2 className="mt-10 font-display text-2xl font-bold text-ink">
        {block.text}
      </h2>
    );
  if (block.type === "ul")
    return (
      <ul className="mt-4 list-disc space-y-2 pl-6 text-ink-soft">
        {block.items.map((item) => (
          <li key={item.slice(0, 40)} className="leading-relaxed">
            {item}
          </li>
        ))}
      </ul>
    );
  return <p className="mt-4 leading-relaxed text-ink-soft">{block.text}</p>;
}

export default function BlogArticlePage({
  params,
}: {
  params: { slug: string };
}) {
  const post = getBlogPost(params.slug);
  if (!post) notFound();
  const related = relatedPosts(post);
  const shareUrl = absoluteUrl(`/blog/${post.slug}`);
  const shareText = encodeURIComponent(post.title);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.description,
          datePublished: post.date,
          dateModified: post.date,
          mainEntityOfPage: shareUrl,
          author: { "@id": `${SITE_URL}/#patrick-diamitani` },
          publisher: { "@id": `${SITE_URL}/#organization` },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: post.faq.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <Breadcrumbs
        items={[
          { name: "Blog", path: "/blog" },
          { name: post.category, path: `/blog/category/${categorySlug(post.category)}` },
          { name: post.title, path: `/blog/${post.slug}` },
        ]}
      />

      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        {post.category}
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        {post.title}
      </h1>
      <p className="mt-4 text-sm text-ink-faint">
        By Patrick Diamitani and the Artispreneur team · {post.date}
      </p>

      <div className="mt-6">
        <AnswerBlock>{post.answer}</AnswerBlock>
      </div>

      <article>
        {post.blocks.map((b, i) => (
          <Block key={i} block={b} />
        ))}
      </article>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-ink">
          Questions artists ask
        </h2>
        <div className="mt-4 space-y-6">
          {post.faq.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold text-ink">{f.q}</h3>
              <p className="mt-1 leading-relaxed text-ink-soft">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <AdSlot surface="blog" house="all-access" slot="article-inline" />

      <MoneyCta
        eyebrow="Do the work"
        title={post.moneySurface.label}
        body={post.moneySurface.blurb}
        href={post.moneySurface.href}
        cta="Start free"
      />

      <section className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-ap border border-line bg-elevated p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
            Free course
          </p>
          <p className="mt-2 text-ink-soft">
            Go deeper with the Academy course behind this guide. Video up top,
            full written lesson underneath.
          </p>
          <Link
            href={`/academy/${post.courseSlug}`}
            className="mt-3 inline-block font-semibold text-brand hover:underline"
          >
            Start the free lesson
          </Link>
        </div>
        <div className="rounded-ap border border-line bg-elevated p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
            Directory
          </p>
          <p className="mt-2 text-ink-soft">{post.directoryHubLabel}.</p>
          <Link
            href={post.directoryHub}
            className="mt-3 inline-block font-semibold text-brand hover:underline"
          >
            Open the hub
          </Link>
        </div>
      </section>

      <p className="mt-8 text-sm text-ink-faint">
        Share this guide:{" "}
        <a
          href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand hover:underline"
        >
          Post on X
        </a>{" "}
        ·{" "}
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand hover:underline"
        >
          Share on LinkedIn
        </a>
      </p>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-ink">
            Related guides
          </h2>
          <ul className="mt-4 space-y-3">
            {related.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/blog/${r.slug}`}
                  className="block rounded-ap border border-line bg-elevated p-4 font-medium text-ink transition hover:border-brand"
                >
                  {r.title}
                  <span className="mt-1 block text-sm font-normal text-ink-soft">
                    {r.description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <NewsletterBlock />
    </div>
  );
}
