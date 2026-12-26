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
    ["What does an EPK cost?", "EPKs are a paid product at artistepks.com. The one-sheet EPK is $19.99 and the full EPK package is $29. Your Artispreneur account itself stays free."],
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

      <section id="epk-examples" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <p className="kicker">Examples</p>
          <h2>Real artists. Real press kits.</h2>
          <p className="sub">Meriwether, Luh Kel and Pat Dia. Tap any card to read the full EPK. <Link href="/products/epk" style={{ fontWeight: 700 }}>See how the EPK agent builds one</Link>.</p>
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

      <section className="steps">
        <div className="wrap">
          <p className="kicker">Start today</p>
          <h2>Three steps to run like a label.</h2>
          <div className="step-grid">
            <article className="step"><div className="n">01</div><h3>Create your free account</h3><p>Sign up free on artispreneur.com. Set up your artist profile and your business basics.</p></article>
            <article className="step"><div className="n">02</div><h3>Add your catalogue</h3><p>Upload your music. Metadata like BPM, frequency and duration is handled for you.</p></article>
            <article className="step"><div className="n">03</div><h3>Run the business</h3><p>Splits written down. Contracts read and created. An EPK that makes you look bookable.</p></article>
          </div>
        </div>
      </section>

      <section className="epk" id="epk">
        <div className="wrap">
          <div className="epk-grid">
            <div>
              <p className="kicker">Electronic press kit</p>
              <h2>Look bookable before you walk in.</h2>
              <p className="sub">Promoters, venues and partners decide fast. A clean EPK puts your music, your story and your proof in one link they can say yes to.</p>
              <ul className="epk-points">
                <li>One link for booking, press and partners.</li>
                <li>Built from your catalogue and your profile.</li>
                <li>Paid at artistepks.com. Simple, one time pricing.</li>
              </ul>
              <div className="cta-row" style={{ justifyContent: "flex-start" }}>
                <a className="btn btn-gold" href="https://artistepks.com" target="_blank" rel="noreferrer">Get your EPK</a>
                <Link className="btn btn-light" href="/intake">Start free first</Link>
              </div>
            </div>
            <div className="price-cards">
              <article className="price-card">
                <div><h3>One-sheet EPK</h3><p>The essentials on one sharp page. Music, bio, highlights, contact.</p></div>
                <div className="price">$19.99<small>One time</small></div>
              </article>
              <article className="price-card featured">
                <div><span className="badge">Full package</span><h3>Full EPK package</h3><p>The complete press kit for booking and press outreach.</p></div>
                <div className="price">$29<small>One time</small></div>
              </article>
              <p className="note">EPKs are a paid product at artistepks.com. Your Artispreneur artist account itself is free.</p>
            </div>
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
          <p className="micro" style={{ textAlign: "center" }}>EPKs are priced separately at artistepks.com: $19.99 one-sheet, $29 full package.</p>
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
            <a className="btn btn-light" href="https://artistepks.com" target="_blank" rel="noreferrer">Get your EPK</a>
          </div>
        </div>
      </section>
    </div>
  );
}
