import type { Metadata } from "next";
import Link from "next/link";
import { createServerAuthClient } from "@/lib/supabase/server";
import {
  CURATED_TOOLKITS,
  isConfigured,
  listConnectedAccounts,
} from "@/lib/composio";
import { ConnectionsClient } from "@/components/integrations/ConnectionsClient";

export const metadata: Metadata = {
  title: "Connections",
  description: "Connect the apps your artist business runs on.",
};

/**
 * /app/connections — the integrations hub.
 *
 * Server-rendered state (auth is already gated by the (app) layout).
 * When Composio isn't configured the page says so honestly instead of
 * rendering a fake grid of working buttons.
 */
export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: { connected?: string };
}) {
  const configured = isConfigured();

  if (!configured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <header className="mb-10">
          <h1 className="font-display text-3xl sm:text-4xl">Connections</h1>
          <p className="mt-2 text-ink-soft">
            Plug in the apps your artist business runs on — Gmail, Drive,
            Spotify, and more — so your agents can work through them.
          </p>
        </header>
        <section className="rounded-ap border border-line bg-elevated p-8 text-center shadow-ap">
          <h2 className="font-display text-xl">Integrations aren&apos;t set up yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
            Connecting your apps needs a Composio project key, and it
            hasn&apos;t been added to this deployment. Nothing here is broken —
            it just isn&apos;t switched on.
          </p>
          <Link
            href="/app/overview"
            className="mt-6 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Back to overview
          </Link>
        </section>
      </div>
    );
  }

  const supabase = createServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let accounts: { id: string; toolkit_slug: string; status: string; alias: string | null }[] =
    [];
  if (user) {
    const result = await listConnectedAccounts(user.id);
    if (result.configured) accounts = result.accounts;
  }
  const bySlug = new Map(accounts.map((a) => [a.toolkit_slug, a]));
  const toolkits = CURATED_TOOLKITS.map((t) => {
    const account = bySlug.get(t.slug) ?? null;
    return {
      ...t,
      connected: account !== null,
      accountId: account?.id ?? null,
      status: account?.status ?? null,
    };
  });

  return (
    <ConnectionsClient
      toolkits={toolkits}
      justConnected={
        typeof searchParams.connected === "string" ? searchParams.connected : null
      }
    />
  );
}
