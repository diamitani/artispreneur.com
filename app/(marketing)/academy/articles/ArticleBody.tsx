import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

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

/** Blog-article typography, matching the Academy lesson guide styling. */
const components: Components = {
  h1: ({ children }) => (
    <h1 className="mt-10 font-display text-3xl font-bold text-ink first:mt-0">
      {children}
    </h1>
  ),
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
  table: ({ children }) => (
    <div className="mt-6 overflow-x-auto rounded-ap border border-line">
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-line bg-elevated px-4 py-3 font-semibold text-ink">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-line px-4 py-3 text-ink-soft">{children}</td>
  ),
};

export function ArticleBody({ markdown }: { markdown: string }) {
  return (
    <div className="article-body">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
