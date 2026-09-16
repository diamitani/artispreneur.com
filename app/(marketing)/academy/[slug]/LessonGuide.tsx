"use client";

import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";

interface LessonGuideProps {
  markdown: string | null;
  ebookHref: string | null;
  courseTitle: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function headingText(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(headingText).join("");
  return "";
}

const components: Components = {
  h2: ({ children }) => {
    const id = slugify(headingText(children));
    return (
      <h2
        id={id}
        className="mt-10 scroll-mt-32 font-display text-2xl font-bold text-ink first:mt-0"
      >
        <a href={`#${id}`} className="no-underline hover:underline">
          {children}
        </a>
      </h2>
    );
  },
  h3: ({ children }) => (
    <h3 className="mt-8 font-display text-lg font-bold text-ink">{children}</h3>
  ),
  h4: ({ children }) => (
    <h4 className="mt-6 font-display text-base font-bold text-ink">{children}</h4>
  ),
  p: ({ children }) => (
    <p className="mt-4 leading-relaxed text-ink-soft">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="mt-4 list-disc space-y-2 pl-6 text-ink-soft">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-4 list-decimal space-y-2 pl-6 text-ink-soft">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-ink">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mt-6 rounded-ap border-l-4 border-gold bg-gold-soft/40 px-5 py-4 text-sm leading-relaxed text-ink-soft">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
      className="font-medium text-brand hover:text-brand-deep hover:underline"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="my-10 border-line" />,
  em: ({ children }) => <em className="text-ink">{children}</em>,
};

/**
 * The written lesson guide, sourced from the Artispreneur Academy Drive
 * archive. Rendered under the video with the course checklist in the rail.
 */
export function LessonGuide({ markdown, ebookHref, courseTitle }: LessonGuideProps) {
  const toc = useMemo(() => {
    if (!markdown) return [];
    return markdown
      .split("\n")
      .filter((l) => l.startsWith("## "))
      .map((l) => l.replace(/^## /, "").trim())
      .filter(Boolean);
  }, [markdown]);

  if (!markdown) {
    return (
      <article>
        <h2 className="font-display text-2xl font-bold text-ink">
          The written guide
        </h2>
        <div className="mt-4 rounded-ap border border-dashed border-line bg-elevated p-8 text-ink-soft">
          <p>
            The full article version of{" "}
            <em className="font-semibold text-ink">“{courseTitle}”</em> is being
            published — the complete walkthrough, templates, and worked
            examples, readable start to finish.
          </p>
        </div>
      </article>
    );
  }

  return (
    <article>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-bold text-ink">
          The written guide
        </h2>
        {ebookHref && (
          <a
            href={ebookHref}
            download
            className="ml-auto inline-flex items-center gap-2 rounded-ap border border-gold bg-gold-soft/40 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-gold-soft"
          >
            <svg
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16"
              />
            </svg>
            Free ebook (PDF)
          </a>
        )}
      </div>

      {toc.length > 0 && (
        <nav
          aria-label="Guide contents"
          className="mt-5 rounded-ap border border-line bg-elevated p-5"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
            In this guide
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {toc.map((t) => (
              <li key={t}>
                <a
                  href={`#${slugify(t)}`}
                  className="text-sm font-medium text-brand hover:text-brand-deep hover:underline"
                >
                  {t}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-2">
        <ReactMarkdown components={components}>{markdown}</ReactMarkdown>
      </div>
    </article>
  );
}
