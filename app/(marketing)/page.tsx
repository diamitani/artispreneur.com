import Link from "next/link";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS, PRO_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { getCourses } from "@/lib/content";
import { pageMetadata } from "@/lib/seo/site";
import EpkExamples from "@/components/marketing/EpkExamples";
import ProductExplorer, { type ExplorerProduct } from "@/components/marketing/home/ProductExplorer";
import { NEXT_PRODUCTS } from "@/lib/marketing/next-products";
import { DIRECTORY_CATEGORY_CARDS } from "@/lib/directory-stats";
import { getShopItems } from "@/lib/shop/catalog";
import "@/components/marketing/home/next-landing.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--nl-sans" });
const condensed = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--nl-condensed" });

export const metadata = pageMetadata({
  title: "Artispreneur · Your Label Workspace and Agent",
  absoluteTitle: true,
  description:
    "Artispreneur is your label workspace and agent. Catalogue, contracts, splits, EPKs, directory and Academy in one place, with agents that draft and you approve. Free account to start.",
  path: "/",
});

export default function MarketingHome() {
  const academyCount = getCourses().length;
  const allAccess = formatPrice(ALL_ACCESS_PRICE_CENTS);
  const pro = formatPrice(PRO_PRICE_CENTS);
  const label = formatPrice(LABEL_PRICE_CENTS);

  const shopItems = getShopItems();
  const shopPreview = shopItems.slice(0, 6);
  const products: ExplorerProduct[] = NEXT_PRODUCTS.map((p) => ({
    ...p,
    short: p.slug === "academy" ? `${academyCount} courses` : p.short,
    body: p.slug === "academy" ? `${academyCount} courses in plain language, from branding and copyright to PRO registration, distribution, booking shows and business taxes.` : p.body,
    points: p.slug === "academy" ? [`${academyCount} courses on the music business`, "Plain language, artist first", "Use it on every release"] : p.points,
    cta: `Explore ${p.name}`,
    href: `/products/${p.slug}`,
  }));

  const faqs = [
    ["Is the artist account really free?", "Yes. A free artist account on artispreneur.com gets you started with your profile, Academy access and free signed-in directory contact access. Paid plans add the full workspace and agent."],
    ["What does an EPK cost?", "Building an EPK in your Artispreneur account is free. artistepks.com also sells a $19.99 one-sheet and a $29 full EPK package."],
    ["How does directory access work?", "Contact access is free when you are signed in. Create a free account, sign in, and you can reach contacts across the updated Music Talent Index of 41,288 canonical entities and the category directory."],
    ["Who is Artispreneur for?", "Independent artists who want to run their music like a label: catalogue, split sheets, contracts, EPK, directory, Academy and business setup in one workspace, with an agent helping on the business side."],
    ["What are the paid plans?", `All-Access is ${allAccess} per month and Pro is ${pro} per month. Label is ${label} per seat per month and is waitlist-gated for labels and teams.`],
  ];

  return (
    <div className={`nl ${barlow.variable} ${condensed.variable}`}>
      <header className="hero">
        <div className="wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo" src="/artispreneur-logo.png" alt="Artispreneur logo, a red A inside a gold laurel wreath" />
          <p className="tagline">Art means business</p>
          <h1>
            <span className="line">Your label</span>
            <span className="line gold">workspace</span>
            <span className="line">and <span className="red">agent.</span></span>
          </h1>
          <p className="lede">Artispreneur handles the <b>business side of music</b>, so you can focus on your craft.</p>
          <div className="cta-row">
            <Link className="btn btn-gold" href="/register-business">Get your EIN</Link>
            <Link className="btn btn-ghost" href="/intake">Create a free account</Link>
          </div>
          <p className="micro"><b>Free EIN guided setup and P.R.O. guide.</b> Catalogue, split sheets, contracts, directory and Academy in one place.</p>
        </div>
      </header>

      <div className="strip" aria-hidden="true">
        <div className="wrap">
          {NEXT_PRODUCTS.slice(0, 6).map((p) => (
            <span key={p.slug}><Link href={`/products/${p.slug}`} style={{ color: "inherit", textDecoration: "none" }}>{p.name}</Link><i /></span>
          ))}
        </div>
      </div>

      <section className="steps" id="ein-first" aria-labelledby="ein-first-heading">
        <div className="wrap">
          <p className="kicker">Start here</p>
          <h2 id="ein-first-heading">Get your EIN first.</h2>
          <p className="sub">Your EIN is the business tax number you use to set up a business bank account. It is free from the IRS. We walk you through it, then your P.R.O. registration.</p>
          <div className="step-grid">
            <article className="step"><div className="n">01</div><h3>Get your E.I.N.</h3><p>Follow the short guide beside the official IRS site. You enter your details there, not here.</p></article>
            <article className="step"><div className="n">02</div><h3>Join a P.R.O.</h3><p>Pick ASCAP or BMI and join on their site, so performance royalties have somewhere to land.</p></article>
            <article className="step"><div className="n">03</div><h3>Register your songs</h3><p>List each song with your P.R.O. and keep the writers and splits with your catalogue.</p></article>
          </div>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="btn btn-gold" href="/register-business">Start your EIN setup</Link>
            <Link className="btn btn-ghost" href="/official">See the full setup checklist</Link>
          </div>
        </div>
      </section>

      <section id="epk-examples" aria-labelledby="get-epk-heading">
        <div className="wrap">
          <p className="kicker">Next: your press kit</p>
          <h2 id="get-epk-heading">Get your EPK.</h2>
          <p className="sub">Your electronic press kit is what bookers, press and sponsors ask for first. Build it free in your Artispreneur account.</p>
          <div className="step-grid">
            <article className="step"><div className="n">01</div><h3>Tell us about you</h3><p>Your artist name, bio facts, links and photos. Only what you give us goes in.</p></article>
            <article className="step"><div className="n">02</div><h3>Pick a design</h3><p>Generate the kit, then choose the layout. Same facts, different look. Review every page.</p></article>
            <article className="step"><div className="n">03</div><h3>Share it</h3><p>Download a PDF for booking or media, or publish it as a page you can link.</p></article>
          </div>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="btn btn-gold" href="/intake?continue=epk">Build your EPK free</Link>
            <a className="btn btn-ghost" href="https://artistepks.com" target="_blank" rel="noreferrer">EPK packages from $19.99</a>
          </div>
          <p className="sub" style={{ marginTop: 40 }}>Real press kits from Meriwether, Luh Kel and Pat Dia. Tap a card to read it.</p>
          <EpkExamples />
        </div>
      </section>

      <section id="booking-follow-up" aria-labelledby="booking-follow-up-heading">
        <div className="wrap">
          <p className="kicker">A job for Artie</p>
          <h2 id="booking-follow-up-heading">Follow up on a booking.</h2>
          <p className="sub">Paste a booking thread. Artie prepares an editable follow-up with a link to your published press kit. You review and copy the draft. Artie doesn&apos;t send it.</p>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="btn btn-gold" href="/app/booking-follow-up">Prepare a follow-up</Link>
          </div>
        </div>
      </section>

      <section id="products">
        <div className="wrap">
          <p className="kicker">The workspace</p>
          <h2>Everything a label does. In your hands.</h2>
          <p className="sub">Start with your E.I.N. and P.R.O. registration, the first things every artist needs. Then pick a tool and see what it takes off your plate.</p>
          <ProductExplorer products={products} />
        </div>
      </section>

      <section className="shop" id="shop">
        <div className="wrap">
          <p className="kicker">The Artist Shop</p>
          <h2>Every skill. Every workflow run.</h2>
          <p className="sub">{shopItems.filter((i) => i.kind === "skill").length} skills and {shopItems.filter((i) => i.kind === "workflow").length} workflow runs from your agent team. Free E.I.N. setup and P.R.O. guide first, all skills with All-Access at $20 per month, workflow runs paid per service. The agent drafts, you approve.</p>
          <div className="shop-grid">
            {shopPreview.map((i) => (
              <article className="shop-card" key={`${i.kind}-${i.slug}`}>
                <div className="meta"><span>{i.kind === "skill" ? "Skill" : "Workflow run"}</span><span className="price-label">{i.priceLabel}</span></div>
                <h3>{i.name}</h3>
                <p>{i.blurb}</p>
                <Link href={i.href}>{i.cta} →</Link>
              </article>
            ))}
          </div>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="btn btn-gold" href="/shop">Browse the full shop</Link>
            <Link className="btn btn-light" href="/register-business">Start free: E.I.N. and P.R.O.</Link>
          </div>
        </div>
      </section>

      <section id="your-ai" aria-labelledby="your-ai-heading">
        <div className="wrap">
          <p className="kicker">Bring your own chat</p>
          <h2 id="your-ai-heading">Use Artispreneur inside Claude, ChatGPT and more.</h2>
          <p className="sub">Add one address to an AI app that supports connectors and ask for a release plan, an EPK outline or a playbook. Sign in to reach your own catalogue, contacts and saved work.</p>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="btn btn-gold" href="/developers">Connect your AI app</Link>
            <Link className="btn btn-ghost" href="/developers#business">For labels and businesses</Link>
          </div>
        </div>
      </section>

      <section id="directory">
        <div className="wrap split">
          <div>
            <p className="kicker">Directory and talent index</p>
            <h2>The people around the music.</h2>
            <p className="sub">The updated Music Talent Index: 41,288 canonical entities deduped from 76,430 source records, with 18,041 artist records and 23,255 industry records. The directory adds category contacts across radio, venues, playlists, blogs, newspapers, podcasts, reviewers and magazines.</p>
            <p className="sub">Contact access is free when you are signed in. Create your free account, sign in, and reach out.</p>
            <div className="chips">
              {DIRECTORY_CATEGORY_CARDS.map((c) => (
                <Link key={c.label} className="chip" href={c.href} style={{ textDecoration: "none", color: "inherit" }}>
                  {c.label} · {c.count.toLocaleString("en-US")}
                </Link>
              ))}
            </div>
            <div className="cta-row" style={{ justifyContent: "flex-start" }}>
              <Link className="btn btn-black" href="/intake">Create a free account</Link>
              <Link className="btn btn-ghost" href="/talent-index">Explore the talent index</Link>
            </div>
          </div>
          <div className="stat">
            <div className="big">41,288</div>
            <p>canonical entities in the updated Music Talent Index, deduped from 76,430 source records. 18,041 artists, 23,255 industry, free contact access for signed-in artists.</p>
          </div>
        </div>
      </section>

      <section id="academy" style={{ paddingTop: 0 }}>
        <div className="wrap split">
          <div>
            <p className="kicker">Artispreneur Academy</p>
            <h2>Learn the business. Keep your rights.</h2>
            <p className="sub">{academyCount} courses on the music business, in plain language. Learn it once, use it on every release.</p>
            <div className="cta-row" style={{ justifyContent: "flex-start" }}>
              <Link className="btn btn-black" href="/academy">Start learning free</Link>
            </div>
          </div>
          <div className="chips">
            <span className="chip hot">{academyCount} courses</span>
            {["Branding", "Copyright", "PRO registration", "Your catalogue", "Distribution", "Booking shows", "Business taxes", "Collecting royalties"].map((chip) => (
              <span key={chip} className="chip">{chip}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="pricing" id="pricing">
        <div className="wrap">
          <div className="center">
            <p className="kicker">Pricing</p>
            <h2>Start free. Upgrade when it pays.</h2>
            <p className="sub">A free artist account gets you in the door. Paid plans add the full workspace and agent.</p>
          </div>
          <div className="tiers">
            <article className="tier">
              <h3>Free</h3><div className="amt">$0</div><div className="per">Forever</div>
              <ul><li>Free artist account</li><li>Artist profile</li><li>Free signed-in directory contact access</li><li>Academy access</li></ul>
              <Link className="btn btn-ghost" href="/intake">Create free account</Link>
            </article>
            <article className="tier featured">
              <span className="badge">For working artists</span>
              <h3>All-Access</h3><div className="amt">{allAccess}</div><div className="per">Per month</div>
              <ul><li>The full label workspace</li><li>Catalogue with metadata handled</li><li>Split sheets managed</li><li>Contract agents</li></ul>
              <Link className="btn btn-gold" href="/pricing">Go All-Access</Link>
            </article>
            <article className="tier">
              <h3>Pro</h3><div className="amt">{pro}</div><div className="per">Per month</div>
              <ul><li>Everything in All-Access</li><li>For artists running a full operation</li><li>Priority workspace tools</li></ul>
              <Link className="btn btn-ghost" href="/pricing">Go Pro</Link>
            </article>
            <article className="tier">
              <h3>Label</h3><div className="amt">{label}</div><div className="per">Per seat, per month</div>
              <ul><li>For labels and teams</li><li>Seats for your roster and staff</li><li>Waitlist-gated</li></ul>
              <Link className="btn btn-ghost" href="/solutions#enterprise">Join the waitlist</Link>
            </article>
          </div>
          <p className="micro" style={{ textAlign: "center" }}>Building an EPK in your account is free. artistepks.com packages: $19.99 one-sheet, $29 full package.</p>
        </div>
      </section>

      <section id="faq">
        <div className="wrap center">
          <p className="kicker">Questions</p>
          <h2>Before you sign up.</h2>
          <div className="faq-list" style={{ textAlign: "left" }}>
            {faqs.map(([q, a], i) => (
              <details key={q} className="faq" open={i === 0}>
                <summary>{q}<span aria-hidden="true">+</span></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="closing">
        <div className="wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/artispreneur-logo.png" alt="Artispreneur logo, a red A inside a gold laurel wreath" />
          <p className="tagline">Art means business</p>
          <h2>Stay on the music. <span className="gold">We handle the business.</span></h2>
          <p>Create your free artist account today, then add an EPK when you are ready to get booked.</p>
          <div className="cta-row">
            <Link className="btn btn-gold" href="/intake">Create a free account</Link>
            <Link className="btn btn-light" href="/intake?continue=epk">Get your EPK</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
