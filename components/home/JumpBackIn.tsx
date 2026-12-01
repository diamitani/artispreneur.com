import Link from "next/link";
import { ArrowRight, ChatsCircle } from "@phosphor-icons/react/dist/ssr";
import { EmptyState, Panel } from "@/components/console/kit";
import { relativeTime, type HomeChat } from "@/lib/home-agents";

/**
 * "Jump back in" — the artist's most recent agent chats across the whole
 * team, newest first, each one tap away from reopening.
 */
export function JumpBackIn({ chats }: { chats: HomeChat[] }) {
  return (
    <Panel
      title="Jump back in"
      action={
        chats.length > 0 ? (
          <Link href="/app" className="text-sm font-semibold text-brand hover:underline">
            New chat
          </Link>
        ) : undefined
      }
    >
      {chats.length === 0 ? (
        <EmptyState
          title="No chats yet"
          body="Ask Artie your first question, or open any agent on your team and start a chat there."
          href="/app"
          cta="Open Ask Artie"
        />
      ) : (
        <ul className="divide-y divide-line">
          {chats.map((c) => (
            <li key={c.id}>
              <Link href={c.href} className="group flex items-center gap-3 py-2.5 text-sm">
                <ChatsCircle className="h-4 w-4 shrink-0 text-ink-faint transition group-hover:text-brand" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink transition group-hover:text-brand">{c.title}</span>
                  <span className="block text-xs text-ink-faint">
                    {c.agentName} · {c.messageCount} {c.messageCount === 1 ? "message" : "messages"}
                  </span>
                </span>
                <time className="shrink-0 text-xs text-ink-faint" dateTime={c.updatedAt}>
                  {relativeTime(c.updatedAt)}
                </time>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-faint opacity-0 transition group-hover:translate-x-0.5 group-hover:text-brand group-hover:opacity-100" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
