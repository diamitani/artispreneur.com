/**
 * One-time setup: create the dedicated Composio project for Artispreneur
 * END USERS ("artispreneur-users"), separate from Patrick's own project.
 *
 *   COMPOSIO_ORG_API_KEY=... npx tsx scripts/composio/create-project.ts
 *
 * Uses POST /api/v3.1/org/owner/project/new (org API key, x-org-api-key).
 * Prints the project id and the project API key ONCE; put the key in the
 * deployment as COMPOSIO_API_KEY (and nowhere else). Never commit it.
 *
 * Isolation model: every connected account in this project is created with
 * user_id = the artist's Supabase auth user id (a UUID), via Connect Link,
 * which creates PRIVATE accounts. The app never creates shared accounts and
 * filters every list/execute by that user id (lib/composio.ts).
 */
const BASE = "https://backend.composio.dev/api/v3.1";

async function main() {
  const orgKey = process.env.COMPOSIO_ORG_API_KEY;
  if (!orgKey) {
    console.error("Set COMPOSIO_ORG_API_KEY (Composio dashboard → Organization settings → API keys).");
    process.exit(1);
  }
  const name = process.env.COMPOSIO_PROJECT_NAME ?? "artispreneur-users";
  const res = await fetch(`${BASE}/org/owner/project/new`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-org-api-key": orgKey },
    body: JSON.stringify({
      name,
      should_create_api_key: true,
      config: {
        display_name: "Artispreneur",
        logo_url: process.env.COMPOSIO_LOGO_URL ?? "https://www.artispreneur.com/icon.png",
        mask_secret_keys_in_connected_account: true,
        // Don't keep tool inputs/outputs in Composio logs (artist data).
        log_visibility_setting: "dont_store_data",
      },
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`Composio answered HTTP ${res.status}: ${text.slice(0, 500)}`);
    process.exit(1);
  }
  const data = JSON.parse(text) as { id: string; name: string; api_key: string | null };
  console.log(`Created Composio project ${data.name} (${data.id}).`);
  if (data.api_key) {
    console.log("Project API key (shown once; set it as COMPOSIO_API_KEY in Vercel, then clear your terminal):");
    console.log(data.api_key);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
