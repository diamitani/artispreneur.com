import Link from "next/link";
import { notFound } from "next/navigation";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { NEXT_PRODUCTS, getNextProduct } from "@/lib/marketing/next-products";
import { pageMetadata } from "@/lib/seo/site";
import EpkExamples from "@/components/marketing/EpkExamples";
import "@/components/marketing/home/next-landing.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--nl-sans" });
const condensed = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--nl-condensed" });

export function generateStaticParams() {
  return NEXT_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getNextProduct(slug);
  if (!product) return {};
  return pageMetadata({
    title: `${product.name} · Artispreneur`,
    description: product.body,
    path: `/products/${product.slug}`,
  });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getNextProduct(slug);
  if (!product) notFound();
  const others = NEXT_PRODUCTS.filter((p) => p.slug !== slug);

  return (
    <div className={`nl ${barlow.variable} ${condensed.variable}`}>
      <section style={{ paddingTop: 120 }}>
        <div className="wrap">
          <p className="kicker">
            <Link href="/" style={{ color: "inherit" }}>Artispreneur</Link> · {product.name}
          </p>
          <h2>{product.title}</h2>
          <p className="sub">{product.body}</p>
          <ul className="epk-points" style={{ maxWidth: 560 }}>
            {product.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            {product.href.startsWith("http") ? (
              <a className="btn btn-gold" href={product.href} target="_blank" rel="noreferrer">{product.cta}</a>
            ) : (
              <Link className="btn btn-gold" href={product.href}>{product.cta}</Link>
            )}
            <Link className="btn btn-ghost" href="/">Back to the homepage</Link>
          </div>

          {product.explainers.map((ex) => (
            <div key={ex.question} style={{ maxWidth: 720, marginTop: 40 }}>
              <p className="kicker">Plain language</p>
              <h2 style={{ fontSize: 40 }}>{ex.question}</h2>
              <p className="sub">{ex.what}</p>
              <p className="sub"><b>Who needs it:</b> {ex.who}</p>
              <p className="sub"><b>What you get:</b> {ex.get}</p>
              <p className="sub"><b>What it costs:</b> {ex.price}</p>
            </div>
          ))}
          {slug === "epk" ? (
            <>
              <div className="epk-video" style={{ maxWidth: 860 }}>
                <video controls playsInline preload="none" poster="https://artistepks.com/epks/img/meriwether-epk-hero.jpg">
                  <source src="https://artistepks.com/video/artistepks-demo-mobile.mp4" type="video/mp4" />
                </video>
                <p>Watch the EPK agent build a kit</p>
              </div>
              <div className="examples">
                <p className="kicker">Examples</p>
                <h2>Real artists. Real press kits.</h2>
                <p className="sub">Meriwether, Luh Kel and Pat Dia. Tap any card to read the full EPK.</p>
                <EpkExamples />
              </div>
            </>
          ) : null}
        </div>
      </section>

      <section className="steps">
        <div className="wrap">
          <p className="kicker">The workspace</p>
          <h2>Everything a label does.</h2>
          <div className="chips">
            {others.map((p) => (
              <Link key={p.slug} className="chip" href={`/products/${p.slug}`} style={{ textDecoration: "none", color: "inherit" }}>
                {p.name}
              </Link>
            ))}
          </div>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="btn btn-black" href="/intake">Create a free account</Link>
            <Link className="btn btn-ghost" href="/">Artispreneur homepage</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
