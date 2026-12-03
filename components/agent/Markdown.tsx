"use client";

import { memo, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Markdown renderer for agent messages, styled for the Signal dashboard theme.
 */
export default function Markdown({ text }: { text: string }) {
  return (
    <div className="ap-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="text-brand underline decoration-brand/40 underline-offset-2 hover:decoration-brand"
            >
              {children}
            </a>
          ),
          strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
          ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          p: ({ children }) => <p className="my-2 leading-relaxed first:mt-0 last:mb-0">{children}</p>,
          h1: ({ children }) => <h1 className="mb-2 mt-4 font-display text-xl first:mt-0">{children}</h1>,
          h2: ({ children }) => <h2 className="mb-2 mt-4 font-display text-lg first:mt-0">{children}</h2>,
          h3: ({ children }) => <h3 className="mb-1 mt-3 font-display text-base first:mt-0">{children}</h3>,
          blockquote: ({ children }) => (
            <blockquote className="my-2 border-l-2 border-brand/60 pl-3 text-ink-soft">{children}</blockquote>
          ),
          code: ({ children }) => (
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-ink">{children}</code>
          ),
          pre: ({ children }) => (
            <pre className="my-2 overflow-x-auto rounded-ap border border-line bg-muted p-3 text-sm">{children}</pre>
          ),
          table: ({ children }) => (
            <div className="my-3 max-w-full overflow-x-auto rounded-ap border border-line" role="region" aria-label="Scrollable document table" tabIndex={0}>
              <table className="w-full border-collapse text-left text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-muted">{children}</thead>,
          th: ({ children }) => <th className="border-b border-line px-3 py-2 font-semibold align-top whitespace-nowrap">{children}</th>,
          td: ({ children }) => <td className="border-b border-line px-3 py-2 align-top min-w-[100px]">{children}</td>,
          hr: () => <hr className="my-4 border-line" />,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

/** Split into blocks at blank lines, ignoring blank lines inside fenced code. */
function splitMarkdownBlocks(text: string): string[] {
  const lines = text.split("\n");
  const blocks: string[] = [];
  let current: string[] = [];
  let inFence = false;
  for (const line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (!inFence && /^\s*$/.test(line)) {
      if (current.length > 0) {
        blocks.push(current.join("\n"));
        current = [];
      }
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) blocks.push(current.join("\n"));
  return blocks;
}

const MarkdownBlock = memo(function MarkdownBlock({ text }: { text: string }) {
  return <Markdown text={text} />;
});

/**
 * Streaming-friendly markdown: finished blocks are memoized, so each new
 * token only re-parses the block still being written instead of the whole
 * reply. Keeps long answers smooth on phones.
 */
export function MemoizedMarkdown({ text }: { text: string }) {
  const blocks = useMemo(() => splitMarkdownBlocks(text), [text]);
  return (
    <>
      {blocks.map((block, i) => (
        <MarkdownBlock key={i} text={block} />
      ))}
    </>
  );
}
