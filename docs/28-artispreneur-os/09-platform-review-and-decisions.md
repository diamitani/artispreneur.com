# Platform review and decisions (October 17, 2026)

What I checked: the live site (www.artispreneur.com, signed out, desktop + phone), the full codebase, and the backend after the QA merge. I didn't sign in to production (no test account), so in-app screens were reviewed from code and a local build.

## 1. How the platform works now (after today's branch)

```mermaid
flowchart LR
  subgraph People
    A[Artist / label / agency]
    D[Developer]
    C[Claude · ChatGPT · Grok · Cursor · Meta · Instinct]
  end
  subgraph Site["Artispreneur website"]
    M[Public site<br/>Platform · Marketplace · Resources · Pricing]
    APP[Workspace /app<br/>Artie + 7 teams, Vault, CRM, Catalog]
    MK[Marketplace<br/>hire pros · downloads · sell]
    DEV[/developers/]
  end
  subgraph Agent["Agent run (one chat turn)"]
    K{Own AI key?}
    BY[BYOK agent<br/>cost-free tools only]
    CR[Credits agent<br/>all tools]
    W[(Credit wallet<br/>plan → free → paid)]
    GW[Vercel AI Gateway]
  end
  subgraph Money["Stripe"]
    SUB[All-Access $9.99/mo<br/>+1,000 credits]
    PK[Credit packs<br/>$5 · $20 · $50]
    DL[Downloads<br/>$9 · $29 · $49 · $149]
    BK[Bookings<br/>creator 90% / us 10%]
  end
  MCP[/mcp/account<br/>OAuth via Supabase/]
  A --> M --> APP
  A --> MK
  D --> DEV --> MCP
  C --> MCP --> APP
  APP --> K
  K -- yes --> BY --> PROV[Artist's provider bills them]
  K -- no --> CR --> W
  W -- reserve, then settle at real cost ×3 --> GW
  SUB --> W
  PK --> W
  MK --> DL
  MK --> BK
```

**How AI gets paid for.** Artists prepay (plan credits, packs) or bring their own key. Every agent turn reserves credits first, then settles at the gateway's real cost × 3, so your Vercel AI Gateway bill is always covered before it happens. Free accounts get 100 starter credits, and a global daily cap (default $10 of real cost) stops a sign-up spike from running up the bill. When there's no AI available, the agent says so and offers buttons: free tools, buy credits, add a key, upgrade. Never an error.

**How plugin platforms connect.** One remote MCP server with standard OAuth 2.1 works in Claude's connector directory, ChatGPT apps, Grok connectors, Cursor/Codex/Claude Code, and any harness that speaks MCP (Meta and Instinct included, where they accept remote MCP). New users sign up on the consent screen, so every install is a sign-up. For platforms that take files instead, the paid downloads cover them.

## 2. Scorecard

| Area | Before today | After this branch | Still to do |
| --- | --- | --- | --- |
| **Trust (UI)** | Marketplace was a different brand with false claims (escrow, "100% payouts"), fake sellers (fixed in the QA PR). Nine flat nav links | One brand, honest copy, menus with sub-pages, empty states that invite founding sellers | Restyle `/connect/*` and `/economy/*` seller tools (still dark theme). Email template is off-brand (purple/dark) |
| **Agent works like ChatGPT agent / Cowork** | Real tool-using agent (10 steps, directory, EPK, split sheets, CRM, Gmail/Drive via Composio with approval). No-AI states were raw errors | Same, plus plain-language "how to continue" buttons. BYOK is a real agent now | Show a live step list (what the agent is doing) and the cost of each turn in the chat; resumable long tasks |
| **BYOK** | Review-only: no tools, 1 step. Off in production (flag not set) | Full agent with every cost-free tool. Paid helpers stay off. Security test updated | Turn on `ARTISPRENEUR_BYOK_ENABLED` (needs `BYOK_ENCRYPTION_KEY`) |
| **Billing** | Daily token caps; "token usage billed separately" promised but not built; AI plans behind a flag | Credit wallet (migration 028), packs via Stripe, real-cost settlement, ledger shown in Settings | Turn on `ARTISPRENEUR_CREDITS_ENABLED` after migration 028. Put the harness, contract-draft and catalog-analysis AI paths on credits too |
| **Composio / integrations** | Built: 30+ curated apps, Composio-managed OAuth, approve-before-send actions (`agent_actions`). Key is set in production | Unchanged; metered app actions are kept off BYOK | Show connected apps on the dashboard; add Spotify for Artists and DistroKid data where Composio supports them |
| **MCP / API** | Public read-only MCP; GPT Actions with a personal key | Signed-in MCP at `/mcp/account` with OAuth, consent page, disconnect in Settings, `/developers` page | Enable the Supabase OAuth server (dashboard), then submit to the Claude directory and the ChatGPT app directory |
| **CRM** | Built but hidden: contacts with stages (to contact → pitched → replied → won/dead), follow-ups, notes; the agent reads and writes it. Only reachable as a tab | Now in the app menu (Directory → My contacts, Submissions); available over MCP | "Save to CRM" button on directory results; activity timeline; Gmail thread sync via Composio |
| **Dashboard** (`/app/home`) | Good bones: onboarding checklist, foundation steps, next moves, catalog, contracts, recent work | Unchanged | Add a credits meter, connected apps, CRM follow-ups due today, and one "Ask Artie" box at the top, so the home page answers "what do I do now" |
| **Marketplace** | Separate site, empty after removing fake sellers | In the main site: hire pros, downloads (live and sellable), sell your services | Recruit 10 founding sellers before promoting "Hire pros" |
| **Downloads** | All skills downloadable free | Paid: skill $9, agent $29, EPK Agent Pro $49, library $149; zip, email, re-download | Run `npm run stripe:sync -- --apply` |

## 3. Decisions made today

| Decision | Choice | Why |
| --- | --- | --- |
| AI billing | Plan credits + prepaid packs + BYOK | Users always prepay, so the gateway bill is covered. Sign-ups get value from $0 tools first |
| Margin | 3x real gateway cost (Patrick) | Covers Stripe fees, free grants and failed runs. BYOK is the escape valve for power users |
| Access | Public value, free sign-up | Keeps SEO and AI-search discovery (the two Bing sign-ups). The app needs a free account, no card |
| Free AI | 100 starter credits once + $10/day global free pool | Immediate value without uncapped spend |
| Marketplace | Inside the main site, three tabs, honest copy | Trust; one brand |
| Downloads | Paid; running skills on-platform stays free | Portability is the product; sign-ups still get everything inside the app |
| Plugins | One OAuth MCP server for every platform | One build, every marketplace; each install is a sign-up |

## 4. Patrick's switch-on checklist (in order)

1. **Merge this branch**, let Vercel deploy.
2. **Supabase → SQL editor:** run `supabase/migrations/028_credit_wallet.sql` and `029_download_purchases.sql`. Both are safe to re-run.
3. **Stripe products:** in a terminal with your **test** key: `STRIPE_SECRET_KEY=sk_test_... npm run stripe:sync` (preview), then add `-- --apply`. Repeat with the live key when ready.
4. **Vercel env (Production):** `ARTISPRENEUR_CREDITS_ENABLED=true`. Optional: `ARTISPRENEUR_FREE_POOL_DAILY_CREDITS` (default 3000). For BYOK: `BYOK_ENCRYPTION_KEY` (run `openssl rand -hex 32`) and `ARTISPRENEUR_BYOK_ENABLED=true`. Redeploy.
5. **Supabase → Authentication → OAuth Server:** enable it, allow dynamic client registration, set the authorization path to `/oauth/consent` and the site URL to `https://www.artispreneur.com`.
6. **Test once yourself:** buy the $5 pack in Stripe test mode → Settings shows 500 credits. Buy a $9 skill → zip downloads and the email arrives. In Claude: add a custom connector with `https://www.artispreneur.com/mcp/account` → sign in → ask "what's my plan?".
7. **Submit:** Claude connector directory and the ChatGPT app directory (they need the privacy policy URL, test credentials and `/developers` as docs). Grok works as a custom connector today.

## 5. Follow-ups found during the review

- 13 leftover duplicate files with numbered names, unused (`app/api/chat/11-route.ts`, `app/(app)/app/settings/10-page.tsx`, `lib/ai/2-user-key.ts` … `6-paid-budget.ts`, `lib/rostr/12-…`/`13-…`/`14-…`, `app/api/harness/runs/15-route.ts`, `components/settings/8-…`/`9-…`). Safe to delete in a cleanup PR.
- Other AI paths still spend the gateway outside credits: harness runs, Vault contract drafts, Catana catalog analysis, ROSTR routing. Each has its own limits; move them onto credits next.
- `/directory` takes 3–6 s to load (from the QA report).
- Duplicate migration numbers 019–027 (from the QA report); 028 and 029 are unique.
