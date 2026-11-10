"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowsOut, ChatCircleDots, X } from "@phosphor-icons/react";
import AgentHomeClient from "@/components/agent/AgentHomeClient";
import { cn } from "@/lib/utils";

/**
 * Ask Artie as a side drawer, reachable from every dashboard page.
 *
 * Reuses the full-screen chat (AgentHomeClient) with URL syncing off, so it
 * never rewrites the page underneath. The chat mounts on first open and then
 * stays mounted while hidden, so a conversation survives closing the drawer
 * and moving between pages. /app keeps the full-screen version.
 */
export function ArtieDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  return (
    <div className={cn("fixed inset-0 z-50", !open && "pointer-events-none")} aria-hidden={!open}>
      <button
        type="button"
        aria-label="Close Artie"
        className={cn("absolute inset-0 bg-[rgba(26,26,26,0.35)] transition-[opacity,visibility] duration-200", open ? "visible opacity-100" : "invisible opacity-0")}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal={open}
        aria-label="Ask Artie"
        className={cn(
          "absolute inset-y-0 right-0 flex w-full flex-col bg-card shadow-ap-xl transition-[transform,visibility] duration-200 ease-out sm:w-[min(28rem,92vw)]",
          // `invisible` also takes the hidden chat out of the tab order.
          open ? "visible translate-x-0" : "invisible translate-x-full",
        )}
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
          <ChatCircleDots className="h-5 w-5 text-brand" weight="fill" aria-hidden />
          <p className="font-display text-base font-bold text-ink">Ask Artie</p>
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/app"
              onClick={onClose}
              className="flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink-soft transition-colors hover:bg-muted hover:text-ink"
              title="Open the full-screen chat"
            >
              <ArrowsOut className="h-4 w-4" aria-hidden /> Full screen
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-muted"
              aria-label="Close Artie"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1">
          <AgentHomeClient seed={null} conversationId={null} syncUrl={false} />
        </div>
      </aside>
    </div>
  );
}
