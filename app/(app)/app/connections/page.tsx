import { previewArgs, approvalBinding } from "@/lib/integrations/actions";
import { preferredAccountsByToolkit } from "@/lib/integrations/connection-status";
import type { Metadata } from "next";
import Link from "next/link";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  CURATED_SLUGS,
  CURATED_TOOLKITS,
  isConfigured,
  listConnectedAccounts,
} from "@/lib/composio";
import { listRecentActions } from "@/lib/integrations/server";
import { ConnectionsClient, type ActivityView } from "@/components/integrations/ConnectionsClient";
import { McpServersPanel, type HostedMcpServer } from "@/components/integrations/McpServersPanel";
import { listServers, type McpServerView } from "@/lib/mcp-client/servers";
import { userMcpToolsEnabled } from "@/lib/mcp-client/tools";

export const metadata: Metadata = {
  title: "Add your tools",
  description: "Connect the apps and MCP servers your artist business runs on.",
};

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.artispreneur.com";
const HOSTED_MCP: HostedMcpServer[] = [
  { name: "Artispreneur account", url: `${SITE}/mcp/account`, description: "Your profile, catalog, roadmap and Vault outputs." },
  { name: "Royalties", url: `${SITE}/mcp/royalties`, description: "PRO, MLC and SoundExchange destinations and run plans. Never sees your tax ID." },
];

async function mcpPanel(userId: string | null) {
  const available = isSupabaseConfigured() && Boolean(userId);
  let servers: McpServerView[] = [];
  if (available && userId) servers = await listServers(createServiceClient(), userId).catch(() => []);
  return <McpServersPanel initial={servers} hosted={HOSTED_MCP} available={available} toolsLive={userMcpToolsEnabled()} />;
}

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
  const {
    data: { user },
  } = isSupabaseConfigured() ? await createServerAuthClient().auth.getUser() : { data: { user: null } };

  if (!configured) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <header className="mb-10">
          <h1 className="font-display text-3xl sm:text-4xl">Add your tools</h1>
          <p className="mt-2 text-ink-soft">
            Plug in the apps and MCP servers your artist business runs on, like Gmail,
            Drive and Spotify, so your AI agent team can work through them.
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
            href="/app/home"
            className="mt-6 inline-block rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Back to home
          </Link>
        </section>
        {await mcpPanel(user?.id ?? null)}
      </div>
    );
  }

  let accounts: { id: string; toolkit_slug: string; status: string; alias: string | null }[] =
    [];
  let statusError: string | null = null;
  if (user) {
    const result = await listConnectedAccounts(user.id);
    if (result.configured) { accounts = result.accounts; statusError = result.error ?? null; }
    else statusError = "App connection status could not be checked. Please try again.";
  }
  // What the team did through these apps, and anything waiting for an OK.
  let activity: ActivityView[] = [];
  if (user && isSupabaseConfigured()) {
    const recent = await listRecentActions(createServiceClient(), user.id, 15).catch(() => null);
    activity = (recent?.rows ?? []).map((r) => ({
      id: r.id,
      summary: r.summary,
      app: r.toolkit_slug,
      status: r.status,
      error: r.error,
      createdAt: r.created_at,
      arguments: [{ key: "selected account", value: approvalBinding(r.arguments)?.accountId ?? "Unbound older request. Cancel and recreate." }, ...previewArgs(r.arguments)],
    }));
  }

  // Apps connected from "Browse all apps" that aren't in the featured grid.
  const otherApps = accounts
    .filter((a) => a.toolkit_slug && !CURATED_SLUGS.has(a.toolkit_slug.toLowerCase()))
    .map((a) => ({ slug: a.toolkit_slug, accountId: a.id, status: a.status }));

  const bySlug = preferredAccountsByToolkit(accounts);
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
      initialStatusError={statusError}
      toolkits={toolkits}
      otherApps={otherApps}
      activity={activity}
      justConnected={
        typeof searchParams.connected === "string" ? searchParams.connected : null
      }
    >
      {await mcpPanel(user?.id ?? null)}
    </ConnectionsClient>
  );
}
