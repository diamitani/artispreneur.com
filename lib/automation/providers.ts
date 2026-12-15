/**
 * The automation providers the agent can use, whether each one is switched on,
 * and plain-English steps to get its key.
 *
 * One list, used by /api/health, the page reader (lib/agent/page-reader.ts)
 * and the setup guide (docs/automation-setup.md). The browser entry is the
 * royalties portal runner (lib/royalties/runner), the one form-filling path. Pure: reads only the env object it is given and
 * never returns a key's value.
 */

export type AutomationProviderId = "firecrawl" | "apify" | "composio" | "portal_runner";

export interface AutomationProvider {
  id: AutomationProviderId;
  name: string;
  /** What the agent uses it for, in one line. */
  usedFor: string;
  /** The main env var that switches it on (the key you paste). */
  envVar: string;
  /** Other settings it needs, all of which must be set. */
  alsoNeeds?: string[];
  /** Where to get the key. */
  getKeyUrl: string;
  /** Beginner steps, in order. */
  steps: string[];
}

export const AUTOMATION_PROVIDERS: readonly AutomationProvider[] = [
  {
    id: "firecrawl",
    name: "Firecrawl",
    usedFor: "Reads official pages (IRS, ASCAP, BMI and others) when a plain fetch is blocked or the page needs a real browser.",
    envVar: "FIRECRAWL_API_KEY",
    getKeyUrl: "https://www.firecrawl.dev/app/api-keys",
    steps: [
      "Sign up at firecrawl.dev (there is a free tier).",
      "Open the dashboard, then API Keys, and copy your key (it starts with fc-).",
      "Add FIRECRAWL_API_KEY to .env.local for your computer and to Vercel → Project → Settings → Environment Variables for the live site, then redeploy.",
    ],
  },
  {
    id: "apify",
    name: "Apify",
    usedFor: "Backup page reader (the RAG Web Browser actor) when Firecrawl is not set up or cannot read a page.",
    envVar: "APIFY_TOKEN",
    getKeyUrl: "https://console.apify.com/settings/integrations",
    steps: [
      "Sign up at apify.com (there is a free monthly credit).",
      "Open Apify Console → Settings → API & Integrations and copy your Personal API token.",
      "Add APIFY_TOKEN to .env.local and to Vercel environment variables, then redeploy.",
    ],
  },
  {
    id: "composio",
    name: "Composio",
    usedFor: "Connects the artist's own Gmail, Google Drive and Calendar so the agent can save or draft through them, only after the artist connects and approves.",
    envVar: "COMPOSIO_API_KEY",
    getKeyUrl: "https://composio.dev",
    steps: [
      "Sign up at composio.dev and create a project for Artispreneur end users (npx tsx scripts/composio/create-project.ts does this).",
      "Open Settings → Project Settings → API Keys and copy the project key.",
      "Add COMPOSIO_API_KEY to .env.local and Vercel, then redeploy. Artists connect their own accounts from /app/connections.",
    ],
  },
  {
    id: "portal_runner",
    name: "Portal runner (Playwright on Cloudflare Browser Run)",
    usedFor:
      "Opens the official sign-up form (BMI, ASCAP, IRS EIN, state LLC) in a cloud browser and fills the answers the artist confirmed. The artist signs in, types their own SSN for the IRS, pays any fee and approves before anything is submitted.",
    envVar: "CLOUDFLARE_BROWSER_API_TOKEN",
    alsoNeeds: ["CLOUDFLARE_ACCOUNT_ID", "ROYALTIES_RUNNER_ENABLED=true"],
    getKeyUrl: "https://dash.cloudflare.com/profile/api-tokens",
    steps: [
      "In the Cloudflare dashboard open My Profile → API Tokens → Create Token → Create Custom Token. Add the permission Account → Browser Rendering → Edit, then create it and copy the token.",
      "Copy your Account ID: in the Cloudflare dashboard press Ctrl+K (Cmd+K on a Mac), type Copy account ID and pick the result. It is also on Workers & Pages → Overview.",
      "In Vercel add CLOUDFLARE_BROWSER_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and ROYALTIES_RUNNER_ENABLED=true, then redeploy.",
      "Portal templates start unverified. Do one supervised run per portal, then mark it verified (or set ROYALTIES_ALLOW_UNVERIFIED_TEMPLATES=true only while you test).",
    ],
  },
];

export interface ProviderStatus { id: AutomationProviderId; name: string; configured: boolean; envVar: string }

function isSet(env: Record<string, string | undefined>, name: string): boolean {
  return Boolean(env[name]?.trim());
}

function isConfigured(p: AutomationProvider, env: Record<string, string | undefined>): boolean {
  if (p.id === "portal_runner") {
    // Same rule as runnerEnabled() in lib/royalties/runner/drivers/playwright-cdp.ts:
    // switched on, plus Cloudflare Browser Run keys or any other CDP browser endpoint.
    const browser = (isSet(env, "CLOUDFLARE_ACCOUNT_ID") && isSet(env, "CLOUDFLARE_BROWSER_API_TOKEN")) || isSet(env, "BROWSER_CDP_URL");
    return env.ROYALTIES_RUNNER_ENABLED === "true" && browser;
  }
  return isSet(env, p.envVar);
}

/** Which providers are switched on. Booleans only; never echoes a value. */
export function automationStatus(env: Record<string, string | undefined>): ProviderStatus[] {
  return AUTOMATION_PROVIDERS.map((p) => ({
    id: p.id,
    name: p.name,
    envVar: p.envVar,
    configured: isConfigured(p, env),
  }));
}

/** One line telling the agent (and the artist) how to switch a provider on. */
export function setupHint(id: AutomationProviderId): string {
  const p = AUTOMATION_PROVIDERS.find((x) => x.id === id)!;
  const extra = p.alsoNeeds?.length ? ` (plus ${p.alsoNeeds.join(", ")})` : "";
  return `${p.name} is not set up. Get a key at ${p.getKeyUrl} and set ${p.envVar}${extra}. Steps: docs/automation-setup.md.`;
}
