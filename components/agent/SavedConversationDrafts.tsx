"use client";

import { DocumentCard } from "./ToolWidgets";

export interface SavedConversationDraft {
  id: string;
  title: string;
  body: string | null;
  type: string;
  status: string;
}

/** Persisted text drafts are not tool calls and must never execute on reopen. */
export default function SavedConversationDrafts({ items }: { items: SavedConversationDraft[] }) {
  const documents = items.filter((item) => item.status === "draft" && item.type !== "video" && item.type !== "epk" && typeof item.body === "string" && item.body.trim().length > 0);
  if (!documents.length) return null;
  return (
    <details className="shrink-0 border-b border-line bg-muted px-4 py-2">
      <summary className="cursor-pointer text-sm font-semibold text-ink">
        Saved drafts ({documents.length})
      </summary>
      <div aria-label="Saved conversation drafts" className="mt-2 max-h-64 overflow-y-auto">
        <p className="text-xs text-ink-soft">Saved text documents from this chat. Other outputs are in your team library.</p>
        {documents.map((item) => (
          <DocumentCard key={item.id} title={item.title} content={item.body ?? ""}
            charCount={(item.body ?? "").length} running={false} itemId={item.id} />
        ))}
      </div>
    </details>
  );
}
