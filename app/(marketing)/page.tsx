import Link from "next/link";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { ALL_ACCESS_PRICE_CENTS, LABEL_PRICE_CENTS, PRO_PRICE_CENTS } from "@/lib/products";
import { formatPrice } from "@/components/billing/format";
import { getCourses } from "@/lib/content";
import { pageMetadata } from "@/lib/seo/site";
import EpkExamples from "@/components/marketing/EpkExamples";
import ProductExplorer, { type ExplorerProduct } from "@/components/marketing/home/ProductExplorer";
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

  const products: ExplorerProduct[] = [
    { name: "Catalogue", short: "Your music, organized", title: "Your catalogue is the asset.", body: "Upload your music and the metadata is handled for you, including BPM, frequency and duration. One clean catalogue powers your splits, your EPK and your releases.", points: ["Upload your music in one place", "Metadata handled: BPM, frequency, duration", "The center of your whole workspace"], cta: "Add your catalogue", href: "/intake" },
    { name: "Split sheets", short: "Who owns what", title: "Who owns what, written down.", body: "Split sheets that say exactly who owns what on every song, managed in your workspace instead of lost in messages and memory.", points: ["Ownership written down per song", "Managed as your catalogue grows", "No more guessing when money arrives"], cta: "Set up your splits", href: "/split-sheets" },
    { name: "Contracts", short: "Agents that read and create", title: "Contracts, read and created for you.", body: "Contract agents read the agreements put in front of you and help create new ones, so you sign with your eyes open.", points: ["Agents that read contracts", "Agents that create new agreements", "Plain language before you sign"], cta: "See contracts", href: "/contracts" },
    { name: "EPK", short: "Look bookable", title: "A press kit that makes you look bookable.", body: "Your electronic press kit puts your music, story and proof in one link for promoters, venues and press. Paid at artistepks.com.", points: ["One-sheet EPK: $19.99", "Full EPK package: $29", "One link for booking and press"], cta: "Get your EPK", href: "https://artistepks.com" },
    { name: "Academy", short: `${academyCount} courses`, title: "Learn the music business.", body: `${academyCount} courses in plain language, from branding and copyright to PRO registration, distribution, booking shows and business taxes.`, points: [`${academyCount} courses on the music business`, "Plain language, artist first", "Use it on every release"], cta: "Start learning", href: "/academy" },
    { name: "Directory", short: "People and services", title: "The people around the music.", body: "A directory and marketplace of people and services around your music, with 18,043 artist contact records. Contact access is free when you are signed in.", points: ["18,043 artist contact records", "Free contact access when signed in", "Marketplace of services for artists"], cta: "Browse the directory", href: "/directory" },
    { name: "EIN and PRO setup", short: "Free flagship setup", title: "Register your business today.", body: "Free EIN guided setup and P.R.O. guide in one wizard. Answer once, then go guided beside the official site or let the browser fill the form and stop for your review. You always tap submit.", points: ["Free EIN guided setup", "Free P.R.O. guide and packet", "Autofill stops for your review"], cta: "Register your business today", href: "/register-business" },
    { name: "ChatGPT plugin", short: "Your agent, in chat", title: "Your agent, where you already work.", body: "The Artispreneur ChatGPT plugin brings your label workspace and agent into chat, so help with the business side is one question away.", points: ["ChatGPT plugin available", "Ask about your business in chat", "Connected to your workspace"], cta: "Try the plugin", href: "/developers" },
  ];

  const faqs = [
    ["Is the artist account really free?", "Yes. A free artist account on artispreneur.com gets you started with your profile, Academy access and free signed-in directory contact access. Paid plans add the full workspace and agent."],
    ["What does an EPK cost?", "EPKs are a paid product at artistepks.com. The one-sheet EPK is $19.99 and the full EPK package is $29. Your Artispreneur account itself stays free."],
    ["How does directory access work?", "Contact access is free when you are signed in. Create a free account, sign in, and you can reach contacts from the directory of 18,043 artist contact records."],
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
          <p className="lede">Artispreneur handles the <b>business side of music</b>, so you can stay on the music.</p>
          <div className="cta-row">
            <Link className="btn btn-gold" href="/register-business">Register your business today</Link>
            <Link className="btn btn-ghost" href="/intake">Create a free account</Link>
          </div>
          <p className="micro"><b>Free EIN guided setup and P.R.O. guide.</b> Catalogue, split sheets, contracts, directory and Academy in one place.</p>
        </div>
      </header>

      <div className="strip" aria-hidden="true">
        <div className="wrap">
          {["Catalogue", "Split sheets", "Contracts", "EPK", "Academy", "Directory"].map((item) => (
            <span key={item}>{item}<i /></span>
          ))}
        </div>
      </div>

      <section className="register" id="register-business">
        <div className="wrap register-grid">
          <div>
            <p className="kicker">Free flagship setup</p>
            <h2>Register your business today.</h2>
            <p className="sub">EIN first, bank account next, P.R.O. after that. One wizard ingests your answers, asks your permission scope by scope, then guides you screen by screen on the official site or fills the form for you and stops for your review. You always tap submit.</p>
            <div className="cta-row" style={{ justifyContent: "flex-start" }}>
              <Link className="btn btn-gold" href="/register-business">Start free EIN setup</Link>
              <Link className="btn btn-light" href="/register-business">Get the free P.R.O. guide</Link>
            </div>
          </div>
          <ul className="register-points">
            <li><b>Guided setup.</b> Exact answer for every IRS screen, copy buttons, checkpoints.</li>
            <li><b>Autofill for me.</b> Browser fills, you review every field, you submit. Failure falls back to guided with no answers lost.</li>
            <li><b>Your permissions.</b> Store, autofill, browser launch and outcome saving are separate, expiring and revocable.</li>
            <li><b>No secrets here.</b> SSN, tax ID and bank details are typed by you only on the official site.</li>
          </ul>
        </div>
      </section>

      <section className="steps" id="how-orders-work">
        <div className="wrap">
          <p className="kicker">How orders work</p>
          <h2>Pick a service. The agent team gets it done.</h2>
          <p className="sub">You think in outcomes: register, protect, release, collect, promote, book. Each service becomes an order. You give the intake and permissions once, the backend agent team works it, you review and submit where the official site requires you, and every order ends with a deliverable and a receipt. Buy one service with no subscription, or subscribe for capacity across all of them.</p>
          <div className="step-grid">
            <article className="step"><div className="n">01</div><h3>Start your business</h3><p>Free EIN guided setup and P.R.O. guide first. Bank, catalogue and splits next.</p></article>
            <article className="step"><div className="n">02</div><h3>Protect and collect</h3><p>Split sheets, contracts, P.R.O. registration and royalty collection as ordered outcomes.</p></article>
            <article className="step"><div className="n">03</div><h3>Release, grow, book</h3><p>EPK, catalogue, directory and Academy proof, handled by the agent team, receipted every time.</p></article>
          </div>
        </div>
      </section>

      <section id="products">
        <div className="wrap">
          <p className="kicker">Pick a service</p>
          <h2>Everything a label does. In your hands.</h2>
          <p className="sub">Pick an outcome. See what you provide, what the agent team returns, and whether it is free or a paid run. Your catalogue sits at the center, and every service works from it.</p>
          <ProductExplorer products={products} />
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

          <div className="epk-video">
            <video controls playsInline preload="none" poster="https://artistepks.com/epks/img/meriwether-epk-hero.jpg">
              <source src="https://artistepks.com/video/artistepks-demo-mobile.mp4" type="video/mp4" />
            </video>
            <p>Watch the EPK agent build a kit</p>
          </div>

          <div className="examples" id="epk-examples">
            <p className="kicker">Examples</p>
            <h2>Real artists. Real press kits.</h2>
            <p className="sub">Meriwether, Luh Kel and Pat Dia. Tap any card to read the full EPK.</p>
            <EpkExamples />
          </div>
        </div>
      </section>

      <section id="directory">
        <div className="wrap split">
          <div>
            <p className="kicker">Directory and marketplace</p>
            <h2>The people around the music.</h2>
            <p className="sub">Find contacts and services around your music, from the directory and marketplace built for independent artists.</p>
            <p className="sub">Contact access is free when you are signed in. Create your free account, sign in, and reach out.</p>
            <div className="cta-row" style={{ justifyContent: "flex-start" }}>
              <Link className="btn btn-black" href="/intake">Create a free account</Link>
              <Link className="btn btn-ghost" href="/directory">Browse the directory</Link>
            </div>
          </div>
          <div className="stat">
            <div className="big">18,043</div>
            <p>artist contact records in the directory, with free contact access for signed-in artists.</p>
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
