import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { ProductMarketingFrame } from "@/components/marketing/ProductMarketingFrame";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Music catalog: songs, metadata and splits",
  description: "Keep your music catalog organized in Artispreneur. Songs, metadata, ownership details and next steps in one workspace.",
  path: "/catalog",
});
export default function CatalogMarketingPage(){
 return <ProductMarketingFrame eyebrow="YOUR MUSIC CATALOG / CATANA" title="Your songs. All the details." description="Bring the business side of each track together: audio, titles, song codes, metadata and ownership details. Start with what you know, then work through what is missing." action="Open your catalog" href="/app/catalog">
 <section className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">BEHIND EVERY RELEASE</p><h2>Give every song a home.</h2><p>A catalog is more than a folder of masters. Keep the information you need for your next release close to the music.</p></div></div><div className="mh-platform-grid">{[["Songs and audio","Keep track records and their audio in your signed-in catalog."],["Metadata","Organize titles, genres, ISRCs and the details around each track."],["Ownership","Prepare splits and keep ownership details alongside your music."],["Next steps","Use the related tools to review distribution and registration work."]].map(([t,b])=><article key={t} className="mh-platform-door"><h3>{t}</h3><p>{b}</p></article>)}</div></section>
 <section className="mh-section"><div className="mh-section-head"><div><p className="mh-kicker">TAKE THE NEXT STEP</p><h2>From organized to release-ready.</h2></div></div><div className="mh-platform-grid">{[["Prepare a split sheet","/services/create-split-sheet-agreement","Put writer shares and roles into a document to review."],["Plan your release","/services/release-music-with-dsp","Work backward from release day with a checklist."],["Check your royalties","/royalty-check","Review registration work around the music."],["Learn the business","/academy","Find a course that explains the job in front of you."]].map(([t,h,b])=><Link key={h} href={h} className="mh-platform-door"><h3>{t}</h3><p>{b}</p><strong>Explore <ArrowRight size={15}/></strong></Link>)}</div><p className="mh-small">Opening your catalog requires sign-in. Organizing a catalog does not itself register your songs, confirm rights or collect royalties.</p></section>
 </ProductMarketingFrame>;
}
