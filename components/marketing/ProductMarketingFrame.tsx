import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { PLATFORM_DOORS } from "@/lib/marketing-navigation";
import type { ReactNode } from "react";
import "@/app/(marketing)/music-home.css";

export function ProductMarketingFrame({ eyebrow, title, description, action, href, children }: { eyebrow:string; title:string; description:string; action:string; href:string; children:ReactNode }) {
 return <div className="music-home mh-product"><div className="mh-product-content"><nav className="mh-chips" aria-label="Platform pages"><Link href="/">Overview</Link><Link href="/agents">Agents</Link><Link href="/catalog">Catalog</Link><Link href="/contracts">Contracts</Link><Link href="/services">Tools</Link><Link href="/academy">Academy</Link></nav><section className="mh-product-hero"><p className="mh-kicker">{eyebrow}</p><h1>{title}</h1><p>{description}</p><Link href={href} className="mh-button">{action}<ArrowRight size={18}/></Link><span className="mh-small">Art Means Business.</span></section>{children}<section className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">YOUR MUSIC BUSINESS OPERATING SYSTEM</p><h2>It all connects.</h2></div></div><div className="mh-platform-grid">{PLATFORM_DOORS.map(d=><Link key={d.href} href={d.href} className="mh-platform-door"><h3>{d.title}</h3><p>{d.body}</p><strong>{d.label}<ArrowRight size={15}/></strong></Link>)}</div></section></div></div>;
}
