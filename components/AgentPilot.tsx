// components/AgentPilot.tsx
"use client";
import { useState, useRef, useEffect } from "react";
export function AgentPilot() {
 const active=useRef<AbortController|null>(null);
 useEffect(()=>()=>active.current?.abort(),[]);
 const [text,setText] = useState("");
 const [reply,setReply] = useState("");
 const [status,setStatus] = useState("");
 const [starterConsent,setStarterConsent] = useState(false);
 const [busy,setBusy] = useState(false);
 async function send() {
  const controller=new AbortController();active.current=controller;
  setBusy(true);setReply("");setStatus("");
  try {
   const response = await fetch("/api/agent-grok",{
    signal:controller.signal,method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({starterConsent,messages:[{role:"user",content:text}]})
   });
   if (!response.ok) {
    const data = await response.json();
    setStatus(data.error ?? "Request failed.");return;
   }
   setStatus(`${response.headers.get("X-Agent-Provider")} / ${response.headers.get("X-Agent-Model")}`);
   if (!response.body) throw new Error("empty_body");
   const reader = response.body.getReader();
   const decoder = new TextDecoder();
   for (;;) {
    const {value,done} = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value,{stream:true});
    setReply(previous=>previous+chunk);
   }
   const tail=decoder.decode();if(tail)setReply(previous=>previous+tail);
  } catch { setStatus(controller.signal.aborted ? "Stopped. This pilot does not save outputs." : "Network error. Try again."); }
  finally { active.current=null;setBusy(false); }
 }
 return <section className="rounded-ap border border-line bg-elevated p-5 space-y-3">
  <h2 className="font-display text-lg">Grok / Groq read-only pilot</h2>
  <p>No transcripts or outputs are saved. Grok reads public courses; the starter is chat-only.</p>
  <p>Starter uses Groq, not Grok. Your xAI key uses your xAI balance.</p>
  <p>Request text goes to the displayed provider. Do not enter secrets.</p>
  <label><input type="checkbox" checked={starterConsent}
   onChange={e=>setStarterConsent(e.target.checked)} />
   Use the Groq starter if I have no saved key. I agree to send request text to Groq.
  </label>
  <textarea className="ph-no-capture sentry-mask block w-full rounded border border-line p-3" aria-label="Message" maxLength={3000} value={text}
   onChange={e=>setText(e.target.value)} disabled={busy}/>
  <button disabled={busy || !text.trim()} onClick={()=>void send()}>
   {busy ? "Working..." : "Send"}
  </button>
  {busy && <button onClick={()=>active.current?.abort()}>Stop</button>}
  <p role="status">{status}</p>
  <pre style={{whiteSpace:"pre-wrap"}}>{reply}</pre>
 </section>;
}
