"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
type Pack={digest:string;trackCount:number;workspace:{workspaceName:string};outputs:{key:string;title:string;body:string}[];memory:{body:string}};
export default function OnboardingPage(){
 const [pack,setPack]=useState<Pack|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[reviewed,setReviewed]=useState(false),[saved,setSaved]=useState(false);
 async function load(){setBusy(true);setError("");try{const r=await fetch("/api/onboarding/starter-pack",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error);setPack(d);setReviewed(false);setSaved(false);}catch(e){setError(e instanceof Error?e.message:"Could not load your preview.");}finally{setBusy(false);}}
 useEffect(()=>{void load();},[]);
 async function save(){if(!pack)return;setBusy(true);setError("");try{const r=await fetch("/api/onboarding/starter-pack",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({digest:pack.digest,reviewed})});const d=await r.json();if(!r.ok)throw new Error(d.error);setSaved(true);}catch(e){setError(e instanceof Error?e.message:"Save failed.");}finally{setBusy(false);}}
 return <div className="mx-auto max-w-5xl px-5 py-10">
 <p className="text-xs font-semibold uppercase tracking-widest text-brand">Build your catalog & workspace</p>
 <h1 className="mt-2 font-display text-4xl">One artist record. Five useful first drafts.</h1>
 <p className="mt-4 max-w-3xl text-ink-soft">Review your saved intake and current Catana catalog together. Create your artist summary, catalog snapshot, Rights self-check, draft EPK one-sheeter and Co-Sign preparation pack, then give Artie the facts you approved.</p>
 <div className="mt-6 grid gap-3 sm:grid-cols-3">
 {[{href:"/intake",title:"1. Artist intake",text:"Save your name, sound, goals and priorities."},{href:"/app/catalog/import",title:"2. Import your catalog",text:"Preview distributor CSV matches without OAuth, or upload audio in Catana."},{href:"/app/connections",title:"3. Connect your sources",text:"Link the apps you use. This preview does not crawl or sync them."}].map(x=><Link key={x.href} href={x.href} className="rounded-ap border border-line bg-elevated p-4 hover:border-brand"><strong>{x.title}</strong><p className="mt-1 text-sm text-ink-soft">{x.text}</p></Link>)}
 </div>
 <Link href="/app/onboarding/website" className="mt-4 block rounded-ap border border-line p-4"><strong>Bring your artist website →</strong><p className="mt-1 text-sm text-ink-soft">Preview bio excerpts, press quotes, booking contacts, tour dates, merch links and colors. Review sources before saving.</p></Link>
 <section className="mt-8 rounded-ap border border-line p-5"><h2 className="font-display text-2xl">Review before saving</h2>
 <p className="mt-2 text-sm text-ink-soft">This first pass uses saved records only, not a live DSP or rights-registry lookup. Unknowns stay unknown. Drafts do not verify rights, grant an LOA, file claims, publish a page or send messages. Fully AI-generated works cannot be filed. Source imports and legal verification remain separate steps.</p>
 {error&&<p role="alert" className="mt-4 text-brand">{error}</p>}
 {!pack&&<button type="button" onClick={load} disabled={busy} className="mt-4 rounded-ap border border-line px-4 py-2">{busy?"Loading saved facts…":"Retry preview"}</button>}
 {pack&&<><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm">{pack.workspace.workspaceName} · {pack.trackCount} catalog records</p><button type="button" disabled={busy} onClick={load} className="text-sm underline">Refresh saved facts</button></div>
 <div className="mt-5 space-y-3">{pack.outputs.map(o=><details key={o.key} className="rounded-ap border border-line bg-elevated p-4"><summary className="cursor-pointer font-semibold">{o.title} <span className="ml-2 text-xs font-normal text-ink-soft">Draft preview</span></summary><pre className="mt-4 whitespace-pre-wrap break-words font-sans text-sm leading-6">{o.body}</pre><button type="button" className="mt-4 rounded-ap border border-line px-3 py-2 text-sm" onClick={()=>{const u=URL.createObjectURL(new Blob([o.body],{type:"text/markdown;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download=`${o.key}.md`;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}}>Download draft .md</button></details>)}</div>
 <details className="mt-3 rounded-ap border border-line p-4"><summary className="cursor-pointer font-semibold">Facts Artie will remember</summary><pre className="mt-4 whitespace-pre-wrap break-words font-sans text-sm">{pack.memory.body}</pre><p className="mt-3 text-sm text-ink-soft">Scoped to this workspace. Review or remove at Settings → Memory. This does not save permissions or private third-party information.</p></details>
 <label className="mt-6 flex items-start gap-3 text-sm"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)} className="mt-1"/>I reviewed these facts and want these five draft outputs and this memory note saved to my workspace.</label>
 <button type="button" onClick={save} disabled={!reviewed||busy||saved} className="mt-4 rounded-ap bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50">{saved?"Saved to your workspace":busy?"Saving…":"Save five starter drafts & reviewed facts"}</button>
 {saved&&<p role="status" className="mt-4">Saved. <Link className="underline" href="/app/library">Open your outputs</Link> or <Link className="underline" href="/app/settings/memory">review Artie&apos;s memory</Link>. Repeating the same snapshot does not create duplicates.</p>}
 </>}
 </section><p className="mt-6 text-sm text-ink-soft">Continue Check → Fix → Prove → Grow with <Link href="/royalty-check" className="underline">Royalty Health Check</Link>, <Link href="/app/vault/contracts" className="underline">Co-Sign contracts</Link>, <Link href="/app/epk" className="underline">EPK</Link> and <Link href="/app/shop/directory" className="underline">Stagecraft directory</Link>. No verified designation is added automatically.</p>
 </div>;
}
