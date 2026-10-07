"use client";
import { useState } from "react";
export function AiPlansCard() {
 const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
 async function checkout(slug:string) { setBusy(true);setError("");try {
  const r=await fetch("/api/billing/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug})});
  const d=await r.json();if(!r.ok){setError(d.error??"Could not start checkout.");return;} if(d.url)window.location.assign(d.url);
 } catch {setError("Could not start checkout.");}finally{setBusy(false);} }
 return <section className="rounded-ap border border-line bg-elevated p-5 shadow-ap"><h2 className="font-display text-lg">AI plans</h2>
 <p className="mt-2 text-sm">Free: use your own provider key. Regular: $19.99/month with Artispreneur credits. Unlimited: $199/month with Artispreneur credits.</p>
 <p className="mt-2 text-sm text-ink-soft">Regular includes 500,000 tokens/day. Unlimited is for individual interactive use, with a 5,000,000-token/day fair-use safeguard, request rate limits and abuse protection. Limits reset at 00:00 UTC. No token overage is charged automatically. Not for resale, key sharing or bulk automation. Existing subscriptions keep their terms.</p>
 <div className="mt-4 flex flex-wrap gap-3"><button disabled={busy} onClick={()=>void checkout("ai-regular")} className="rounded border border-brand px-4 py-2 text-sm">Regular - $19.99/month</button><button disabled={busy} onClick={()=>void checkout("ai-unlimited")} className="rounded border border-brand px-4 py-2 text-sm">Unlimited - $199/month</button></div><p role="status" className="mt-3 text-sm">{error}</p></section>;
}
