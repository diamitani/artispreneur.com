# Build guide

Work top to bottom. Tags: **[N]** necessity, **[A]** allocate, **[P]** priority, **[O]** optional. 🔑 means only Patrick can do it.

## Phase 0: PreD, is it worth building?

- [x] **0.1 Find the gap [N].** Label tables existed with no way to use them.
- [ ] **0.2 🔑 Settle "Label OS" ownership [N].** *Done when:* the hackathon group has confirmed in writing whether the name and ideas are yours to use.
- [ ] **0.3 🔑 Talk to 3 managers [A].** Ask: "How do you find out a split was never signed?" *Done when:* you have 3 answers in their own words.

## Phase 1: D1, design

- [x] **1.1 Consent model [N].** Three things to share, none pre-ticked.
- [x] **1.2 Seat rules [N].** 3 pilot seats; paid seats only while the plan is active.
- [x] **1.3 Architecture diagram [A].**

## Phase 2: D2, develop

- [x] **2.1 migration 073 [N].** *Test:* `npm run test:roster-sql`.
- [x] **2.2 Roster rules and API [N].** `lib/roster/`, `app/api/roster/`.
- [x] **2.3 Dashboard, invite page, Settings card [N].**
- [x] **2.4 Landing page [A].**
- [x] **2.5 Ask Artie and MCP tools [A].**
- [x] **2.6 Seat checkout, switched off [P].**

## Phase 3: D3, deploy

### 3.1 🔑 Apply migration 073 [N]

- [ ] Open Supabase, choose the website project, then **SQL Editor**, then **New query**.
- [ ] Open `supabase/migrations/073_roster_invites.sql` on GitHub, copy all of it, paste it and press **Run**.
- [ ] *Done when:* it says "Success. No rows returned".

### 3.2 🔑 Open the pilot [N]

- [ ] In Vercel, open the project, then **Settings**, then **Environment Variables**.
- [ ] Add `ROSTER_WORKSPACE_ENABLED` with the value `true` for Production.
- [ ] Go to **Deployments**, open the menu on the latest one and choose **Redeploy**.
- [ ] *Done when:* `/for-managers` shows **Create your roster**.

### 3.3 🔑 Try it with two accounts [N]

- [ ] As a manager, create a roster and make a link for an artist's email you control.
- [ ] In a private window, sign in as that artist, open the link and share **Songs and splits** only.
- [ ] *Done when:* the manager sees the songs, sees nothing about contracts, and loses access after the artist leaves in Settings.

### 3.4 🔑 Add a privacy policy line [N]

- [ ] Say that artists can choose to share records with a manager, what those are, and how to stop. *Done when:* it is on `/privacy`, before you invite people you don't know.

### 3.5 🔑 Invite 3 managers you know [A]

- [ ] Send each one `/for-managers`. *Done when:* 3 rosters have at least one artist.

## Phase 4: D4, learn and fix

- [ ] **4.1 Weekly numbers [N].** Run the SQL in the KPI doc. *Done when:* it is a repeating calendar item.
- [ ] **4.2 Watch one manager use it [N].** Say nothing and write down where they stop. *Done when:* the top problem is fixed.
- [ ] **4.3 🔑 Decide on seats at week 6 [A].** *If yes:*
  - [ ] Decide the Label price against Pro.
  - [ ] Preview the Stripe prices with `npm run stripe:sync`, then create them with `npm run stripe:sync -- --apply`.
  - [ ] In the Stripe billing portal settings, allow customers to change quantity for the Label price.
  - [ ] Set `LABEL_CHECKOUT_ENABLED=true` and redeploy.
  - [ ] *Done when:* a real 5-seat purchase shows "of 5" on the roster page, and has been refunded.

## Next build, once 3 managers are active

- [ ] **5.1 Release check per artist [P].** Reuse `check_release_readiness`. *Done when:* a song with wrong splits can't show as ready.
- [ ] **5.2 "Weekly roster review" playbook [P].** Add it to an existing agent in `cloudflare/agents/`, then run `npm run agents:build` and `npm run artie:skills:build`. *Done when:* its evals pass and the output is a draft.
- [ ] **5.3 Weekly check as a background job [P].** Use `cloudflare/src/jobs/`; no second runtime. *Done when:* the manager gets a saved draft, not an email.
- [ ] **5.4 Send through the manager's own Gmail [P].** Use the existing approval flow. *Done when:* nothing leaves without a press of Approve.
- [ ] **5.5 Manager proposes a fix, artist approves [P].**
- [ ] **5.6 Second person on a roster [O].** `roster_members.role` already allows it.
