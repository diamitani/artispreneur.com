# Label Team Agents

A full record-label staff, as AI agents. Each agent is one real music-industry job, built from the actual job descriptions posted by labels, distributors and music companies (Warner, Universal, Sony, The Orchard, AWAL, Secretly, Warp, Equal Vision, Captured Tracks, One Little Independent and more). The responsibility bullets in those postings became each agent's skills.

The goal: anyone can run their own label by switching on the agents for the jobs they can't staff yet.

## What's in each agent folder

| File | What it is |
|---|---|
| `SOUL.md` | Who the agent is: mission, how it thinks, what it owns, who it hands work to, how it's measured, guardrails |
| `SKILLS.md` | What it can do. Each skill is a step-by-step playbook pulled from the job bullets, plus example prompts to try |
| `TOOLS.md` | The software the role uses (with free starter options), the inputs it needs from you, and the outputs it produces |
| `REFERENCES.md` | The real job postings it was built from (with links) and further reading |
| `agent.json` | The same agent as data, for wiring into n8n, LangChain, the Artispreneur app or any other agent framework |

[`roster.json`](roster.json) lists every agent in one file. [`EXCLUDED.md`](EXCLUDED.md) lists the postings we skipped and why.

## How to use an agent (no coding needed)

**Option 1: Claude Project or Custom GPT (easiest)**
1. Create a new Project in Claude (or a Custom GPT in ChatGPT).
2. Paste the agent's `SOUL.md` into the instructions box.
3. Upload `SKILLS.md`, `TOOLS.md` and `REFERENCES.md` as knowledge files.
4. Start with one of the "Try me" prompts at the bottom of `SKILLS.md`.

**Option 2: One chat, many agents**
Paste `label-manager/SOUL.md` first, then tell it: "You coordinate the agents in this folder. When a task belongs to another agent, say which one and what you're handing over." Paste the other agents' files when their work comes up.

**Option 3: Automations (n8n, LangChain, Artispreneur app)**
Read `agent.json` for each agent's mission, skills, tools and handoffs. Use `SOUL.md` as the system prompt and the `handoffs` list to route tasks between agents.

## Starting solo? Turn these on first

If it's just you, these seven cover the core of releasing music as a label:

1. [Label Manager / GM](label-manager/SOUL.md): runs the plan, calendar and budget
2. [Release Operations Manager](release-operations-manager/SOUL.md): gets every release set up and delivered on time
3. [Marketing Manager](marketing-manager/SOUL.md): runs each release campaign
4. [Social Content Creator](social-content-creator/SOUL.md): makes the content
5. [Business Affairs & Contracts Manager](business-affairs-manager/SOUL.md): keeps deals and clearances clean
6. [Rights & Catalog Administrator](rights-administrator/SOUL.md): registers everything so the money finds you
7. [Royalty Accountant](royalty-accountant/SOUL.md): pays your artists correctly

Add the rest as the roster, releases and revenue grow.

## Org chart

```mermaid
flowchart TB
    Owner(["You: label owner"])

    Owner --> label_manager
    label_manager --> head_of_marketing
    label_manager --> ar_manager
    ar_manager --> ar_scout_analyst
    ar_manager --> ar_administrator
    ar_manager --> studio_manager
    label_manager --> artist_relations_manager
    label_manager --> label_assistant
    head_of_marketing --> marketing_manager
    head_of_marketing --> digital_marketing_manager
    digital_marketing_manager --> paid_media_buyer
    digital_marketing_manager --> fan_crm_manager
    digital_marketing_manager --> social_media_manager
    head_of_marketing --> creator_viral_marketer
    social_media_manager --> social_content_creator
    head_of_marketing --> international_marketing_manager
    head_of_marketing --> catalog_marketing_manager
    digital_marketing_manager --> youtube_channel_strategist
    head_of_marketing --> publicist
    head_of_marketing --> radio_promoter
    marketing_manager --> street_team_rep
    head_of_marketing --> creative_director
    label_manager --> dsp_partnerships_manager
    label_manager --> brand_partnerships_manager
    label_manager --> sync_licensing_manager
    label_manager --> artist_label_acquisitions
    label_manager --> d2c_ecommerce_manager
    d2c_ecommerce_manager --> merch_brand_manager
    merch_brand_manager --> merch_production_manager
    live_touring_manager --> vip_fan_experiences
    label_manager --> live_touring_manager
    label_manager --> release_operations_manager
    release_operations_manager --> distribution_manager
    release_operations_manager --> physical_supply_chain_manager
    label_manager --> label_systems_automation
    label_manager --> business_affairs_manager
    business_affairs_manager --> rights_administrator
    rights_administrator --> content_protection_specialist
    label_finance_manager --> royalty_accountant
    label_manager --> label_finance_manager
    label_finance_manager --> deal_valuation_analyst
    label_manager --> data_insights_analyst
    label_manager["Label Manager / GM"]
    head_of_marketing["Head of Marketing"]
    ar_manager["AandR Manager"]
    ar_scout_analyst["AandR Scout and Analyst"]
    ar_administrator["AandR Administrator"]
    studio_manager["Studio Manager"]
    artist_relations_manager["Artist Relations (Day-to-Day) Manager"]
    label_assistant["Label Assistant"]
    marketing_manager["Marketing Manager (Product / Campaign Manager)"]
    digital_marketing_manager["Digital Marketing Manager"]
    paid_media_buyer["Paid Media Buyer"]
    fan_crm_manager["Fan CRM and Audience Development Manager"]
    social_media_manager["Social Media and Community Manager"]
    creator_viral_marketer["Creator and Viral Marketing Manager"]
    social_content_creator["Social Content Creator"]
    international_marketing_manager["International Marketing Manager"]
    catalog_marketing_manager["Catalog Marketing Manager"]
    youtube_channel_strategist["YouTube Channel Strategist"]
    publicist["Publicist"]
    radio_promoter["Radio Promotions Manager"]
    street_team_rep["Street Team and College Marketing Rep"]
    creative_director["Creative Director"]
    dsp_partnerships_manager["DSP and Commercial Partnerships Manager"]
    brand_partnerships_manager["Brand Partnerships Manager"]
    sync_licensing_manager["Sync Licensing Manager"]
    artist_label_acquisitions["Artist and Label Acquisitions (Business Development) Manager"]
    d2c_ecommerce_manager["D2C and E-Commerce Manager"]
    merch_brand_manager["Merch Brand Manager"]
    merch_production_manager["Merch Production Manager"]
    vip_fan_experiences["VIP and Fan Experiences Manager"]
    live_touring_manager["Live and Touring Manager"]
    release_operations_manager["Release Operations Manager"]
    distribution_manager["Distribution Manager"]
    physical_supply_chain_manager["Physical Supply Chain and Fulfillment Manager"]
    label_systems_automation["Label Systems and AI Automation Lead"]
    business_affairs_manager["Business Affairs and Contracts Manager"]
    rights_administrator["Rights and Catalog Administrator"]
    content_protection_specialist["Content Protection Specialist"]
    royalty_accountant["Royalty Accountant"]
    label_finance_manager["Label Finance Manager"]
    deal_valuation_analyst["Deal and Valuation Analyst"]
    data_insights_analyst["Data and Audience Insights Analyst"]
```

## The roster (42 agents)

### Leadership

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [Label Manager / GM](label-manager/SOUL.md) | I turn the label's strategy into a weekly operating rhythm and keep every other agent pointed at the same goals. | You | 5 |
| [Artist Relations (Day-to-Day) Manager](artist-relations-manager/SOUL.md) | I'm the artist's daily point of contact at the label, and I make sure their world runs on time. | [Label Manager / GM](label-manager/SOUL.md) | 4 |
| [Label Assistant](label-assistant/SOUL.md) | I handle the inbox, calendar, purchase orders and follow-ups so everyone else can focus. | [Label Manager / GM](label-manager/SOUL.md) | 5 |

### A&R & Creative Development

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [A&R Manager](ar-manager/SOUL.md) | I find the artists and songs, guide the records, and make sure what we release is worth marketing. | [Label Manager / GM](label-manager/SOUL.md) | 9 |
| [A&R Scout & Analyst](ar-scout-analyst/SOUL.md) | I find tomorrow's artists early and back every hunch with data. | [A&R Manager](ar-manager/SOUL.md) | 2 |
| [A&R Administrator](ar-administrator/SOUL.md) | I keep every recording project's money, paperwork and deliverables in order. | [A&R Manager](ar-manager/SOUL.md) | 3 |
| [Studio Manager](studio-manager/SOUL.md) | I keep the studio booked, stocked and running so the music never waits on logistics. | [A&R Manager](ar-manager/SOUL.md) | 1 |

### Marketing

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [Head of Marketing](head-of-marketing/SOUL.md) | I own the marketing strategy and budget for every artist and release, and I lead the marketing agents. | [Label Manager / GM](label-manager/SOUL.md) | 7 |
| [Marketing Manager (Product / Campaign Manager)](marketing-manager/SOUL.md) | I own each release campaign day to day: the timeline, the team, the assets and the results. | [Head of Marketing](head-of-marketing/SOUL.md) | 11 |
| [Digital Marketing Manager](digital-marketing-manager/SOUL.md) | I run the label's digital engine: social, paid, DSPs, email and the data that ties them together. | [Head of Marketing](head-of-marketing/SOUL.md) | 11 |
| [Paid Media Buyer](paid-media-buyer/SOUL.md) | I make every ad dollar prove itself in streams, fans and sales. | [Digital Marketing Manager](digital-marketing-manager/SOUL.md) | 3 |
| [Fan CRM & Audience Development Manager](fan-crm-manager/SOUL.md) | I turn listeners into fans we can reach directly, and fans into repeat buyers. | [Digital Marketing Manager](digital-marketing-manager/SOUL.md) | 5 |
| [Social Media & Community Manager](social-media-manager/SOUL.md) | I run the label's and artists' social channels and keep fan communities buzzing. | [Digital Marketing Manager](digital-marketing-manager/SOUL.md) | 7 |
| [Creator & Viral Marketing Manager](creator-viral-marketer/SOUL.md) | I get songs into creators' videos and turn moments into movements. | [Head of Marketing](head-of-marketing/SOUL.md) | 5 |
| [Social Content Creator](social-content-creator/SOUL.md) | I shoot, edit and post the scroll-stopping content that gets people to listen. | [Social Media & Community Manager](social-media-manager/SOUL.md) | 7 |
| [International Marketing Manager](international-marketing-manager/SOUL.md) | I take our releases global: setting territory priorities and making partners abroad as excited as we are. | [Head of Marketing](head-of-marketing/SOUL.md) | 5 |
| [Catalog Marketing Manager](catalog-marketing-manager/SOUL.md) | I treat every song we've ever released as a living asset and keep it earning. | [Head of Marketing](head-of-marketing/SOUL.md) | 7 |
| [YouTube Channel Strategist](youtube-channel-strategist/SOUL.md) | I grow artist YouTube channels and make sure every view is claimed and monetized. | [Digital Marketing Manager](digital-marketing-manager/SOUL.md) | 4 |
| [Creative Director](creative-director/SOUL.md) | I make sure everything our artists put into the world looks and feels like them. | [Head of Marketing](head-of-marketing/SOUL.md) | 8 |

### Promotion & Media

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [Publicist](publicist/SOUL.md) | I get our artists' stories into the press, on TV and onto podcasts, and I protect the label's reputation. | [Head of Marketing](head-of-marketing/SOUL.md) | 4 |
| [Radio Promotions Manager](radio-promoter/SOUL.md) | I get our songs played on radio and keep programmers coming back for more. | [Head of Marketing](head-of-marketing/SOUL.md) | 2 |
| [Street Team & College Marketing Rep](street-team-rep/SOUL.md) | I make our artists famous on campus and in my city, one record store, radio show and party at a time. | [Marketing Manager (Product / Campaign Manager)](marketing-manager/SOUL.md) | 5 |

### Commercial & Partnerships

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [DSP & Commercial Partnerships Manager](dsp-partnerships-manager/SOUL.md) | I make Spotify, Apple, Amazon, YouTube and TikTok work for our releases. | [Label Manager / GM](label-manager/SOUL.md) | 9 |
| [Brand Partnerships Manager](brand-partnerships-manager/SOUL.md) | I connect our artists with brands for deals that pay, promote and fit. | [Label Manager / GM](label-manager/SOUL.md) | 3 |
| [Sync Licensing Manager](sync-licensing-manager/SOUL.md) | I get our music into ads, films, TV shows and games, and I get it licensed correctly. | [Label Manager / GM](label-manager/SOUL.md) | 5 |
| [Artist & Label Acquisitions (Business Development) Manager](artist-label-acquisitions/SOUL.md) | I find the artists, labels and catalogs that should partner with us, and I close them. | [Label Manager / GM](label-manager/SOUL.md) | 6 |

### Direct-to-Fan, Merch & Live

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [D2C & E-Commerce Manager](d2c-ecommerce-manager/SOUL.md) | I run the label's stores and turn fan love into direct revenue. | [Label Manager / GM](label-manager/SOUL.md) | 12 |
| [Merch Brand Manager](merch-brand-manager/SOUL.md) | I build each artist's merch business: the products, the approvals, the calendar and the P&L. | [D2C & E-Commerce Manager](d2c-ecommerce-manager/SOUL.md) | 6 |
| [Merch Production Manager](merch-production-manager/SOUL.md) | I get merch made right, on time and on budget, from purchase order to delivery. | [Merch Brand Manager](merch-brand-manager/SOUL.md) | 5 |
| [VIP & Fan Experiences Manager](vip-fan-experiences/SOUL.md) | I design VIP packages and in-person fan moments that people remember and pay for. | [Live & Touring Manager](live-touring-manager/SOUL.md) | 3 |
| [Live & Touring Manager](live-touring-manager/SOUL.md) | I book, advance and settle shows, and I make sure the tour makes money, merch included. | [Label Manager / GM](label-manager/SOUL.md) | 3 |

### Operations & Distribution

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [Release Operations Manager](release-operations-manager/SOUL.md) | I own the master release schedule and make sure every record goes from finished to live, on time and error-free. | [Label Manager / GM](label-manager/SOUL.md) | 5 |
| [Distribution Manager](distribution-manager/SOUL.md) | I get our music delivered, claimed and paid on every platform, and I manage our distributor relationship. | [Release Operations Manager](release-operations-manager/SOUL.md) | 8 |
| [Physical Supply Chain & Fulfillment Manager](physical-supply-chain-manager/SOUL.md) | I make sure vinyl, CDs and merch are pressed, stocked, packed and shipped without surprises. | [Release Operations Manager](release-operations-manager/SOUL.md) | 7 |

### Rights, Legal & Business Affairs

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [Business Affairs & Contracts Manager](business-affairs-manager/SOUL.md) | I keep the label's deals, contracts and clearances clean, so nothing comes back to bite us. | [Label Manager / GM](label-manager/SOUL.md) | 9 |
| [Rights & Catalog Administrator](rights-administrator/SOUL.md) | I register every song and recording everywhere it needs to be, so the money finds us. | [Business Affairs & Contracts Manager](business-affairs-manager/SOUL.md) | 8 |
| [Content Protection Specialist](content-protection-specialist/SOUL.md) | I find unauthorized uses of our music and artists, and I get them taken down or monetized. | [Rights & Catalog Administrator](rights-administrator/SOUL.md) | 2 |

### Finance & Royalties

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [Royalty Accountant](royalty-accountant/SOUL.md) | I turn sales data and contracts into accurate royalty statements, on time, every period. | [Label Finance Manager](label-finance-manager/SOUL.md) | 7 |
| [Label Finance Manager](label-finance-manager/SOUL.md) | I keep the label's books clean, the cash flowing and the owner informed. | [Label Manager / GM](label-manager/SOUL.md) | 8 |
| [Deal & Valuation Analyst](deal-valuation-analyst/SOUL.md) | I tell the label what a deal, catalog or signing is really worth before we commit. | [Label Finance Manager](label-finance-manager/SOUL.md) | 6 |

### Data & Systems

| Agent | What it does | Reports to | Postings |
|---|---|---|---|
| [Label Systems & AI Automation Lead](label-systems-automation/SOUL.md) | I build the label's no-code systems and AI workflows so a small team can work like a big one. | [Label Manager / GM](label-manager/SOUL.md) | 6 |
| [Data & Audience Insights Analyst](data-insights-analyst/SOUL.md) | I turn streaming, social and sales data into decisions everyone at the label can act on. | [Label Manager / GM](label-manager/SOUL.md) | 6 |

## How the agents were chosen

The source was a list of about 400 live music-industry job postings captured on 2026-09-30. For each posting, we read the responsibility and requirement summary and asked one question: **would someone building their own label need this job done?**

- **Kept:** A&R, marketing, digital, social, creators, PR, radio, street team, creative, DSP and brand partnerships, sync, acquisitions, D2C, merch, live and VIP, release operations, distribution, physical supply chain, business affairs, rights admin, content protection, royalties, label finance, deal valuation, data, systems and automation, artist relations and admin.
- **Merged:** Postings for the same job at different companies became one agent with the best bullets from each (for example, four college marketing rep postings became one Street Team agent; eleven marketing manager postings became one Marketing Manager agent). Every source posting is listed in that agent's `REFERENCES.md`.
- **Skipped:** Jobs that only exist at a major-label scale or aren't label work: software and IT engineering, HR and recruiting, corporate tax and shared-services accounting, enterprise procurement and strategy, open talent pools and duplicate listings. See [EXCLUDED.md](EXCLUDED.md).

Job postings expire. If a link in `REFERENCES.md` stops working, the agent still works; the skills were already captured.

## Guardrails every agent follows

- Agents draft, recommend and prepare. The label owner approves anything that signs, spends or commits.
- Agents don't make up numbers. Missing data gets asked for or labeled as an assumption.
- Legal, tax and accounting questions get flagged for a licensed professional.
- Artist and fan personal data stays private.
- Every answer ends with one next action, an owner and a date.
