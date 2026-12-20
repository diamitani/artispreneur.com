# Automation setup: reading official pages and filling sign-up forms

Plain-English guide for switching on the tools behind the "get an EIN",
"join a PRO (BMI / ASCAP)" and "form an LLC" skills. Everything here is
optional: with nothing set up, Ask Artie still reads official pages directly
and gives the artist a step-by-step checklist. It says plainly when a site
blocks it instead of guessing.

You can check what is switched on at any time: open `/api/health` on the live
site and look at the `automation` section (it shows `true` / `false` only,
never a key).

## The one path (how the pieces fit)

| Job | What does it | Key needed |
| --- | --- | --- |
| Read an official page (IRS, BMI, ASCAP rules, hours, fees) | `fetch_web_page` chat tool → `lib/agent/page-reader.ts`: tries a direct read, then Firecrawl, then Apify | `FIRECRAWL_API_KEY` and/or `APIFY_TOKEN` (optional) |
| Fill a sign-up form (BMI, ASCAP, SESAC, IRS EIN, state LLC) | `plan_royalty_registration` chat tool → portal runner `lib/royalties/runner/` (Playwright driving a Cloudflare Browser Run cloud browser) | Cloudflare token + account ID |
| Connect the artist's own apps (Gmail, Google Drive, etc.) | Composio (`lib/composio.ts`) | `COMPOSIO_API_KEY` |

There is one form-filling path, the portal runner. We did not add Selenium:
Playwright already does the same job, and two browser tools would mean two
things to maintain.

## Where keys go

1. **On your computer**: copy `.env.example` to `.env.local` and paste the key
   after the `=`. `.env.local` is never committed to GitHub.
2. **On the live site**: Vercel → your project → Settings → Environment
   Variables → add the same name and value → then **redeploy** (Deployments →
   the latest one → Redeploy). Keys only take effect after a redeploy.

Never paste a key into chat, a GitHub issue or a commit.

## 1. Firecrawl (reads pages that block servers)

Used when a plain fetch is blocked or the page needs a real browser. The IRS
site, for example, refuses many cloud servers.

1. Sign up at <https://www.firecrawl.dev> (there is a free tier).
2. Open <https://www.firecrawl.dev/app/api-keys> and copy your key (starts with `fc-`).
3. Set `FIRECRAWL_API_KEY` in `.env.local` and Vercel, then redeploy.

## 2. Apify (backup page reader)

Used only if Firecrawl is missing or fails. It runs Apify's "RAG Web Browser".

1. Sign up at <https://apify.com> (free plan available).
2. Open <https://console.apify.com/settings/integrations> and copy your **Personal API token**.
3. Set `APIFY_TOKEN` in `.env.local` and Vercel, then redeploy.

## 3. Composio (connect the artist's own apps)

1. Sign up at <https://composio.dev> and create a project for Artispreneur
   end users (`npx tsx scripts/composio/create-project.ts` does this for you).
2. Settings → Project Settings → API Keys → copy the project key.
3. Set `COMPOSIO_API_KEY`, then redeploy. Artists connect their own accounts
   from `/app/connections`.

## 4. Portal runner (fills the official sign-up forms)

Playwright opens the official form in a Cloudflare cloud browser and fills
the answers the artist already reviewed.

**Cloudflare API token**

1. Log in to <https://dash.cloudflare.com>.
2. Top right: your profile icon → **My Profile** → **API Tokens** → **Create Token**.
3. Pick **Create Custom Token**. Give it a name like `artispreneur-browser`.
4. Under Permissions choose **Account** → **Browser Rendering** → **Edit**.
5. **Continue to summary** → **Create Token** → copy it (you only see it once).
6. Set it as `CLOUDFLARE_BROWSER_API_TOKEN`.

**Cloudflare account ID**

In the dashboard press `Ctrl+K` (`Cmd+K` on a Mac), type **Copy account ID**
and pick the result. It is also on Workers & Pages → Overview. Set it as
`CLOUDFLARE_ACCOUNT_ID`.

**Switch it on**

Set `ROYALTIES_RUNNER_ENABLED=true` in Vercel and redeploy. Without it the
runner stays off and the app says so.

**Verify each portal once**

Portals change their forms, so every template starts as *unverified* and the
runner refuses to run it. For your first test, set
`ROYALTIES_ALLOW_UNVERIFIED_TEMPLATES=true`, run one registration while
you watch it, check that every field landed in the right place, then mark the
template verified in `lib/royalties/runner/plan.ts` and remove that setting.
Do not leave it on in production.

(Instead of Cloudflare you can point `BROWSER_CDP_URL`, and optionally
`BROWSER_CDP_TOKEN`, at any other Chrome DevTools browser endpoint.)

### What the runner will and won't do

- It fills names, address, dates and other answers the artist reviewed.
- Nothing is submitted until the artist confirms that exact plan. If any
  answer changes after they confirm, they have to confirm again.
- The artist signs in, solves CAPTCHAs, does ID checks and pays any fee
  in the live browser view. Artispreneur never types card numbers.
- **IRS EIN**: the artist types their own SSN or ITIN in the live browser.
  The runner never types it, and SSNs are never collected in chat.
- Screenshots black out sensitive fields. Typed secrets never appear in logs.

### Known limits

- **The IRS blocks many cloud servers.** If the IRS site refuses the cloud
  browser, the artist applies in their own browser using the EIN checklist
  Artie writes. The online EIN tool runs Mon–Fri 6 a.m.–1 a.m., Sat 6 a.m.–9
  p.m., Sun 6 p.m.–midnight (Eastern), allows 1 EIN per responsible party per
  day and times out after 15 minutes idle.
- **ASCAP**: writer applications must be submitted by the writer. The runner
  pre-fills; the writer submits.
- No PRO offers a public sign-up API, so browser filling is the only automated
  route.

## How it is tested

- `tests/page-reader.test.ts`: the direct → Firecrawl → Apify chain, with no real network.
- `tests/royalties-security.test.ts`: secrets never leak, screenshots masked, submit needs a matching confirmation.
- `tests/royalties-runner-browser.test.ts`: launches a real headless Chromium,
  runs the real BMI plan through the real Playwright driver against a local
  practice form, and checks it fills every field, stops before submit, and
  submits only after confirmation. Skips on machines without Chromium.

None of the tests touch a live portal. A real run against BMI, ASCAP or the
IRS has not been recorded yet; that is the "verify each portal once" step above.
