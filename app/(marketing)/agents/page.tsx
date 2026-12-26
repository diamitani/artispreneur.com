import { rosterEnabled } from "@/lib/roster/flags";
import { ArtistSpecialistGrid } from "@/components/agent/ArtistSpecialistGrid";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { ProductMarketingFrame } from "@/components/marketing/ProductMarketingFrame";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Your AI artist manager and label team",
  description: "Meet Artie, your AI artist manager. Explore specialist teams, music-business tools and downloadable role playbooks.",
  path: "/agents",
});
export default function AgentsMarketingPage(){
 return <ProductMarketingFrame eyebrow="YOUR AI ARTIST MANAGER" title="Meet Artie. Meet your team." description="One place to ask for help with the business around your music. Start with your goal, choose the right job, and keep the finished work in your workspace." action="Meet your manager" href="/intake">
 <div className="mh-section"><ArtistSpecialistGrid /></div>
 <section className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">AGENT / SKILL / TOOL</p><h2>Different words. Clear jobs.</h2></div></div><div className="mh-platform-grid">{[["Agent","A team member with an area to focus on, like press or booking."],["Skill","A packaged job with inputs, steps and a result, like a bio or split sheet."],["Tool","A capability used in the work, like directory search or a document maker."],["Your decision","Read the output, check the facts and approve before sending or publishing."]].map(([t,b])=><article key={t} className="mh-platform-door"><h3>{t}</h3><p>{b}</p></article>)}</div></section>
 <section className="mh-downloads"><div><p className="mh-kicker">YOUR AI LABEL TEAM</p><h3>Role playbooks for a bigger operation.</h3><p>Explore label roles and downloadable agents separately from your in-app team. {rosterEnabled() ? "Look after several artists? The roster workspace shows what each one needs to fix first." : "The multi-artist roster workspace is planned, not open yet."}</p></div><Link href="/for-managers">See the roster workspace <ArrowRight size={16}/></Link></section>
 <section className="mh-downloads"><div><h3>Prefer your own AI setup?</h3><p>Browse packaged agents and skills for download. These are playbooks to use in your own tools, not a claim that every outside app is already connected.</p></div><Link href="/marketplace?tab=downloads">Browse downloads <ArrowRight size={16}/></Link></section>
 </ProductMarketingFrame>;
}
