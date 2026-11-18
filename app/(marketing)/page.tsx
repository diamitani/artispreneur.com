import Link from "next/link";
import Image from "next/image";
import { ArrowRight, House, VinylRecord, UsersThree, SquaresFour, BookOpen, AddressBook, Sparkle } from "@phosphor-icons/react/dist/ssr";
import { PLATFORM_DOORS } from "@/lib/marketing-navigation";
import { getSkills } from "@/lib/skills/catalog";
import { ALL_ACCESS_PRICE_CENTS, PRO_PRICE_CENTS, LABEL_PRICE_CENTS, formatPriceCents } from "@/lib/products";
import { AGENT_DOWNLOAD_CENTS, FLAGSHIP_AGENT_CENTS, LIBRARY_CENTS, SKILL_DOWNLOAD_CENTS } from "@/lib/downloads/catalog";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { TryArtie } from "@/components/marketing/TryArtie";
import { EntitySchema } from "@/components/content/blocks";
import "./music-home.css";
import { MusicHomeInteractions } from "@/components/marketing/MusicHomeInteractions";

// Marketing-only redesign. Agent runtime, auth, entitlements and APIs stay unchanged.
// Inventory: 12 Artist Team + 42 Label Team + EPK Pro; 48 packaged Shop skills.
const AGENT_TOTAL = 55;
const ARTIST_TEAM_COUNT = 12;
const LABEL_TEAM_COUNT = 42;
const LABEL_SOURCE_POSTINGS = 244;
const EPK_SUBAGENT_COUNT = 11;

const VALUES = [
  { name: "Quality", ask: "Is it quality work?", body: "Outputs worth putting your name on." },
  { name: "Professionalism", ask: "Does it look professional?", body: "Delivered and presented like a real label." },
  { name: "Accessible", ask: "Can any artist use it?", body: "The industry, brought closer. No jargon without an explanation." },
  { name: "Effective", ask: "Does it produce a result?", body: "Built to produce results, not noise." },
  { name: "Fun", ask: "Is it enjoyable to use?", body: "It is already hard out here." },
];

const CHAIN = [
  { who: "You", what: "Ask in plain words: “Help me release my single in six weeks.”" },
  { who: "Artie", what: "Your AI manager. Knows your story, breaks the goal into steps and picks one next win." },
  { who: "A team", what: "Press, Release, Business, Booking, Content or Outreach takes the task." },
  { who: "A skill", what: "A step-by-step playbook that finishes the job the right way." },
  { who: "Your Vault", what: "The finished EPK, plan or contract is saved and ready to use." },
];

const ARTIST_TEAM = [
  {
    role: "Your manager",
    name: "Artie, the Orchestrator",
    body: "The manager agent: keeps the artist's context, plans the week and hands work to specialists.",
    skills: ["Artist Profile", "Goal Setting", "Weekly Win Plan", "Teach Your Agent"],
  },
  {
    role: "Press & media",
    name: "EPK Builder Agent",
    body: "Press kits with bios in three lengths, a readiness score and a claims audit.",
    skills: ["EPK Build"],
  },
  {
    role: "Brand & creative",
    name: "Brand Strategist",
    body: "Positioning, narrative and visual identity guidelines.",
    skills: ["Brand Positioning", "Brand Guidelines", "Brand Logo"],
  },
  {
    role: "Content & social",
    name: "Content Producer",
    body: "Content calendars and posts in the artist's voice.",
    skills: ["Content Calendar"],
  },
  {
    role: "Promotion & PR",
    name: "PR Manager",
    body: "Press campaigns and media pitching built on a real hook.",
    skills: ["PR Campaign", "Media Pitching"],
  },
  {
    role: "Release & logistics",
    name: "Distribution Manager",
    body: "Release plans, distribution readiness and royalty setup.",
    skills: ["Release Plan", "Distribution Readiness", "Royalty Readiness"],
  },
  {
    role: "Booking & touring",
    name: "Booking Manager",
    body: "Venue and promoter outreach for the right cities and dates.",
    skills: ["Booking Outreach"],
  },
  {
    role: "CRM & relationships",
    name: "Outreach & CRM Manager",
    body: "Playlist, press and booking outreach with a follow-up pipeline.",
    skills: ["Media Pitching", "Playlist Curator Pitching", "Booking Outreach", "Industry Contact Finder"],
  },
  {
    role: "Finance & accounting",
    name: "Finance Manager",
    body: "Budgets, runway and the money side of releases and tours.",
    skills: ["Budget & Runway", "Expense Manager", "Business Tax Filing", "Royalty Tracker"],
  },
  {
    role: "Business & legal",
    name: "Contracts Agent",
    body: "Explains music contracts and drafts split sheets.",
    skills: ["Contract Explainer", "Split Sheet Agreement", "Music Licensing Brief"],
  },
  {
    role: "Business & legal",
    name: "Legal & Business Setup Agent",
    body: "Entity, EIN, PRO and copyright basics, in order.",
    skills: ["Business Setup Checklist", "EIN Registration", "LLC Formation", "C-Corp Formation", "PRO Registration"],
  },
  {
    role: "Strategy & management",
    name: "Career Strategist",
    body: "Goals, weekly wins and the single next move.",
    skills: ["Weekly Win Plan", "Goal Setting", "Business Plan"],
  },
];

/* Department names, agent counts and example roles verified against
   agents/label-team/roster.json (2026-11-15). */
const LABEL_DEPARTMENTS = [
  { name: "Leadership", count: 3, examples: "Label Manager / GM, Artist Relations Manager, Label Assistant" },
  { name: "Marketing", count: 12, examples: "Head of Marketing, Marketing Manager, Social Content Creator" },
  { name: "A&R & Creative Development", count: 4, examples: "A&R Manager, A&R Scout & Analyst, Studio Manager" },
  { name: "Promotion & Media", count: 3, examples: "Publicist, Radio Promotions Manager, Street Team Rep" },
  { name: "Commercial & Partnerships", count: 4, examples: "DSP & Commercial Partnerships, Brand Partnerships, Sync Licensing" },
  { name: "Direct-to-Fan, Merch & Live", count: 5, examples: "D2C & E-Commerce, Merch Brand Manager, Live & Touring" },
  { name: "Operations & Distribution", count: 3, examples: "Release Operations Manager, Distribution Manager" },
  { name: "Data & Systems", count: 2, examples: "Label Systems & AI Automation Lead, Data & Audience Insights" },
  { name: "Rights, Legal & Business Affairs", count: 3, examples: "Business Affairs & Contracts, Rights & Catalog Admin" },
  { name: "Finance & Royalties", count: 3, examples: "Royalty Accountant, Label Finance Manager, Deal & Valuation" },
];

export default function MarketingHome() {
  const skills = getSkills();
  const categories = Array.from(new Set(skills.map(s => s.category)));
  const quickStarts = ["create-an-epk", "release-music-with-dsp", "create-split-sheet-agreement", "get-ein"]
    .map(slug => skills.find(s => s.slug === slug)).filter((s): s is typeof skills[number] => Boolean(s));
  const shortcuts = [
    { name: "Home", href: "/", Icon: House },
    { name: "Your team", href: "/agents", Icon: UsersThree },
    { name: "Tools", href: "#shop", Icon: SquaresFour },
    { name: "Playbuild", href: "/playbuild", Icon: VinylRecord },
    { name: "Directory", href: "/directory", Icon: AddressBook },
    { name: "Academy", href: "/academy", Icon: BookOpen },
  ];
  return (
    <div className="music-home">
      <EntitySchema />
      <MusicHomeInteractions />
      <aside className="mh-rail" aria-label="Explore Artispreneur">
        <p className="mh-kicker">YOUR NEXT CHAPTER</p>
        <nav>{shortcuts.map(({name, href, Icon}, i) => <Link key={name} href={href} className={i === 0 ? "mh-active" : ""}><Icon size={22} weight={i === 0 ? "fill" : "regular"}/>{name}</Link>)}</nav>
        <div className="mh-rail-note"><Sparkle size={25}/><h2>Independent.<br/>Not on your own.</h2><p>The music is yours.<br/>Build the business around it.</p><Link href="/intake">Create your workspace <ArrowRight size={16}/></Link></div>
        <span className="mh-rail-bottom">ART MEANS BUSINESS.</span>
      </aside>

      <div className="mh-content">
        <nav className="mh-chips" aria-label="Jump to a section"><a href="#team">Meet your team</a><a href="#shop">Find a tool</a><a href="#label">For labels</a><a href="#pricing">Plans</a></nav>
        <section className="mh-hero" aria-labelledby="home-heading">
          <div className="mh-hero-copy"><p className="mh-kicker">BUILT FOR INDEPENDENT ARTISTS</p><h1 id="home-heading">Your music business<br/><span>operating system.</span></h1><p>Your AI artist manager. Your AI label team. Contracts, catalog, contacts, courses and the tools to move your music business forward, in one workspace.</p><div className="mh-actions"><Link className="mh-button" href="/intake">Start free <ArrowRight size={20} weight="bold"/></Link><a href="#try" className="mh-text-link">Meet Artie first</a></div><span className="mh-hero-foot">Your music. Your business. Your call.</span></div>
          <div className="mh-record-art" aria-hidden="true"><div className="mh-vinyl"/><div className="mh-sleeve"><span>ARTISPRENEUR / VOL. 01</span><Image src="/artispreneur-logo-knockout.png" alt="" width={160} height={160} priority/><strong>ART MEANS<br/>BUSINESS.</strong><div>THE INDEPENDENT ERA <span>↗</span></div></div></div>
        </section>
        <dl className="mh-stats">{[[String(AGENT_TOTAL), "AI agents in the library"],[String(skills.length), "music-business tools"],[DIRECTORY_TOTAL_LABEL, "industry contacts"]].map(([n,t]) => <div key={t}><dt>{t}</dt><dd>{n}</dd></div>)}</dl>

        <section className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">ONE PLATFORM. YOUR WHOLE BUSINESS.</p><h2>Find your next move.</h2><p>The team, tools and knowledge around your music, with a clear place for each.</p></div></div><div className="mh-platform-grid">{PLATFORM_DOORS.map((d,i)=><Link key={d.href} href={d.href} className="mh-platform-door"><span>{String(i+1).padStart(2,"0")}</span><h3>{d.title}</h3><p>{d.body}</p><strong>{d.label} <ArrowRight size={15}/></strong></Link>)}</div></section>

        <section className="mh-section" aria-labelledby="start-heading"><div className="mh-section-head"><div><p className="mh-kicker">LESS ADMIN. MORE ART.</p><h2 id="start-heading">What are we making today?</h2></div><Link href="/services">All tools <ArrowRight size={18}/></Link></div><div className="mh-start-grid">{quickStarts.map((s,i) => <Link href={`/services/${s.slug}`} key={s.slug} className={`mh-start-card mh-tone-${i}`}><div className="mh-start-icon">{["EPK", "OUT NOW", "50 / 50", "OFFICIAL"][i]}</div><div><h3>{s.name}</h3><p>{s.deliverables[0]}</p></div><span className="mh-circle" aria-hidden="true">↗</span></Link>)}</div></section>

        <section id="team" className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">THE ARTIST TEAM / {ARTIST_TEAM_COUNT} AGENTS</p><h2>Your people. On call.</h2><p>Artie runs point. Eleven specialists help you move the work forward.</p></div><Link href="/marketplace?tab=downloads">Browse agents <ArrowRight size={18}/></Link></div><ul className="mh-shelf">{ARTIST_TEAM.map((a,i) => <li key={a.name}><Link className="mh-agent-card" href={i === 0 ? "/intake" : "/marketplace?tab=downloads"}><div className={`mh-cover mh-tone-${i%6}`}><span className="mh-cover-top">ARTISPRENEUR / {String(i+1).padStart(2,"0")}</span><strong>{a.role.replace(" & "," + ")}</strong><span className="mh-cover-bottom">YOUR INDEPENDENT TEAM <span>↗</span></span></div><h3>{a.name}</h3><p>{a.body}</p></Link></li>)}</ul><p className="mh-shelf-hint">Scroll to meet the whole team →</p></section>

        <section id="shop" className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">THE ARTIST SHOP</p><h2>Every part of the business.</h2><p>{skills.length} tools. Real jobs. A clear result to take with you.</p></div><Link href="/services">Open the Shop <ArrowRight size={18}/></Link></div><div className="mh-category-grid">{categories.map((cat,i) => <a key={cat} href={`#category-${i}`} className={`mh-category mh-tone-${i%6}`}><h3>{cat}</h3><span>{skills.filter(s=>s.category===cat).length} tools</span><span className="mh-category-arrow">↗</span></a>)}</div><div className="mh-tool-list">{categories.map((cat,i) => <details key={cat} id={`category-${i}`}><summary><span>{String(i+1).padStart(2,"0")}</span><strong>{cat}</strong><span>{skills.filter(s=>s.category===cat).length} tools</span><span>+</span></summary><ul>{skills.filter(s=>s.category===cat).map(s=><li key={s.slug}><Link href={`/services/${s.slug}`}><div><h3>{s.name}</h3><p>{s.deliverables[0]}</p></div><span>{s.minutes} min</span><ArrowRight size={18}/></Link></li>)}</ul></details>)}</div></section>

        <section className="mh-feature"><div className="mh-epk-art" aria-hidden="true"><p>THE PRESS KIT</p><div><span>YOUR<br/>NEXT<br/>STAGE.</span><span>↗</span></div><p>EPK AGENT PRO / ARTISPRENEUR</p></div><div><p className="mh-kicker">YOUR FIRST IMPRESSION, SORTED.</p><h2>Open doors.<br/>Send a better EPK.</h2><p>Your story, music and press links, brought together in a booking-ready press kit. Start with the EPK tool, or take EPK Agent Pro into your own AI setup.</p><div className="mh-meta-pills"><span>{EPK_SUBAGENT_COUNT} specialist sub-agents</span><span>5 templates</span></div><Link className="mh-button" href="/services/create-an-epk">Build your press kit <ArrowRight size={18}/></Link><p className="mh-small">EPK Agent Pro download: {formatPriceCents(FLAGSHIP_AGENT_CENTS)} one time.</p></div></section>

        <section id="how" className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">FROM IDEA TO SOMETHING YOU CAN USE</p><h2>One manager. Many specialists.</h2></div></div><ol className="mh-chain">{CHAIN.map((c,i)=><li key={c.who}><span>{String(i+1).padStart(2,"0")}</span><h3>{c.who}</h3><p>{c.what}</p></li>)}</ol><p className="mh-small">Your agent prepares the work. You review it before posting, sending or publishing.</p></section>
        <section id="try" className="mh-try"><TryArtie/></section>

        <section id="label" className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">THE LABEL TEAM / {LABEL_TEAM_COUNT} ROLE AGENTS</p><h2>Think like a label.<br/>Move like an independent.</h2><p>Role-specific playbooks built from {LABEL_SOURCE_POSTINGS} real music-industry job postings. Find help for the jobs you need to cover.</p></div><Link href="/label-os">Explore Label OS <ArrowRight size={18}/></Link></div><ul className="mh-departments">{LABEL_DEPARTMENTS.map(d=><li key={d.name}><span>{String(d.count).padStart(2,"0")}</span><div><h3>{d.name}</h3><p>{d.examples}</p></div></li>)}</ul></section>

        <section id="pricing" className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">YOUR NEXT LEVEL</p><h2>Start free. Grow from here.</h2><p>Monthly plans. Your music business at your pace.</p></div><Link href="/pricing">Compare plans <ArrowRight size={18}/></Link></div><div className="mh-plans">{[
          {name:"Free",price:"$0",per:"forever",body:"Your artist profile, business registration wizard, industry directory and Academy previews.",href:"/intake",cta:"Start free"},
          {name:"All-Access",price:formatPriceCents(ALL_ACCESS_PRICE_CENTS),per:"/ month",body:"Your seven-agent team, every Artist Shop skill, the full Academy and more assistant use.",href:"/pricing",cta:"Get All-Access"},
          {name:"Pro",price:formatPriceCents(PRO_PRICE_CENTS),per:"/ month",body:"Everything in All-Access, with higher limits for artists and managers doing more.",href:"/pricing",cta:"Explore Pro"},
          {name:"Label",price:formatPriceCents(LABEL_PRICE_CENTS),per:"/ seat / month · planned",body:"Roster dashboard, team seats and combined royalty reports are planned, not available to buy.",href:"/pricing",cta:"Explore Label"},
        ].map((p,i)=><article key={p.name} className={i===1?"mh-plan mh-plan-featured":"mh-plan"}><span className="mh-kicker">{p.name}</span><p className="mh-plan-price">{p.price}<span>{p.per}</span></p><p>{p.body}</p><Link className={i===1?"mh-button":"mh-button mh-button-outline"} href={p.href}>{p.cta}</Link></article>)}</div><p className="mh-small">Paid plans are billed monthly. Cancel anytime. Directory contacts and CSV are free for signed-in artists.</p><div className="mh-downloads"><div><h3>Your tools. Wherever you work.</h3><p>One-time downloads: skills {formatPriceCents(SKILL_DOWNLOAD_CENTS)}, Artist Team agents {formatPriceCents(AGENT_DOWNLOAD_CENTS)}, EPK Agent Pro {formatPriceCents(FLAGSHIP_AGENT_CENTS)}, complete Artist Team library {formatPriceCents(LIBRARY_CENTS)}.</p></div><Link href="/marketplace?tab=downloads">Browse downloads <ArrowRight size={18}/></Link></div></section>

        <section className="mh-manifesto"><p className="mh-kicker">ART MEANS BUSINESS.</p><h2>Independent shouldn&apos;t<br/>mean doing it all alone.</h2><p>You already do the work of an entire label. Artispreneur brings your team, tools and finished work into one place, so you can get back to making music.</p><ul>{VALUES.map(v=><li key={v.name}><strong>{v.name}</strong><span>{v.body}</span></li>)}</ul><Link href="/intake" className="mh-button">Meet your team <ArrowRight size={20}/></Link></section>
      </div>
      <div className="mh-dock" role="region" aria-label="Start your music workspace"><div className="mh-dock-label"><span className="mh-dock-art"><Image src="/artispreneur-logo-knockout.png" width={34} height={34} alt=""/></span><div><strong>Your next chapter starts here.</strong><span>Artispreneur · Art Means Business.</span></div></div><div className="mh-dock-middle"><span>YOUR MUSIC</span><i/><span>YOUR BUSINESS</span></div><Link href="/intake" className="mh-button">Start free <ArrowRight size={18}/></Link></div>
    </div>
  );
}
