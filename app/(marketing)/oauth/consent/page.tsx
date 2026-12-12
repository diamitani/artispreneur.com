import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerAuthClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Connect an app | Artispreneur", robots: { index: false } };
export const dynamic = "force-dynamic";

const CAN = [
  "See your email, plan and AI credit balance",
  "Search the music industry directory",
  "Read your CRM contacts and add new ones when you ask",
  "Read your catalog and the deliverables saved in your Vault",
];
const CANNOT = [
  "Spend your AI credits or charge your card",
  "Send emails or messages, or publish anything",
  "See your password or payment details",
];

/**
 * OAuth consent for MCP clients (Claude, ChatGPT, Grok, Cursor…). Supabase
 * Auth's OAuth 2.1 server sends people here with an authorization_id after
 * they start "Connect Artispreneur" in their AI app.
 */
export default async function ConsentPage({ searchParams }: { searchParams: { authorization_id?: string } }) {
  const id = searchParams.authorization_id ?? "";
  if (!/^[A-Za-z0-9-]{8,80}$/.test(id) || !isSupabaseConfigured()) {
    return <Shell><p className="text-ink-soft">This connection link is invalid or has expired. Start again from your AI app.</p></Shell>;
  }
  const supabase = createServerAuthClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/oauth/consent?authorization_id=${id}`)}`);

  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) {
    return <Shell><p className="text-ink-soft">This connection request has expired or was already used. Start again from your AI app.</p></Shell>;
  }
  if ("redirect_url" in data && data.redirect_url) redirect(data.redirect_url);
  const details = data as { client: { name?: string; client_name?: string; uri?: string }; redirect_uri: string };
  const appName = details.client?.name || details.client?.client_name || "An AI app";
  let host = "";
  try { host = new URL(details.redirect_uri).host; } catch { /* shown without host */ }

  return (
    <Shell>
      <h1 className="font-display text-3xl font-bold text-ink">Connect {appName} to Artispreneur</h1>
      <p className="mt-2 text-ink-soft">
        Signed in as <strong className="text-ink">{user.email}</strong>.{host && <> After you approve, you&apos;ll go back to <strong className="text-ink">{host}</strong>.</>}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <section className="rounded-ap border border-line bg-card p-4">
          <h2 className="text-sm font-semibold text-ink">{appName} will be able to</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">{CAN.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>
        <section className="rounded-ap border border-line bg-card p-4">
          <h2 className="text-sm font-semibold text-ink">It can&apos;t</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">{CANNOT.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>
      </div>
      <form method="post" action="/api/oauth/decision" className="mt-6 flex flex-wrap gap-3">
        <input data-clarity-mask="true" type="hidden" name="authorization_id" value={id} />
        <button name="decision" value="approve" className="rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep">Allow access</button>
        <button name="decision" value="deny" className="rounded-ap border border-line px-5 py-2.5 text-sm font-semibold text-ink hover:bg-muted">Deny</button>
      </form>
      <p className="mt-4 text-xs text-ink-soft">You can disconnect any app later in Settings.</p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">{children}</div>;
}
