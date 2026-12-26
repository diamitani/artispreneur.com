"use client";
import { useState } from "react";
import { GUIDES, PRO_OFFICIAL_LINKS, type SetupGuide } from "@/lib/register-business/guided";

/**
 * Guided setup: read, tap the official link, enter it once over there.
 * Zero data entry in Artispreneur by design. The only inputs are progress
 * checkboxes, which collect nothing.
 */
export default function GuidedSetup({ guide }: { guide: SetupGuide }) {
  const [done, setDone] = useState<number[]>([]);
  const toggle = (n: number, checked: boolean) =>
    setDone((d) => (checked ? [...d, n] : d.filter((x) => x !== n)));

  return (
    <section className="card guide" aria-label={guide.title}>
      <h2>{guide.title}</h2>
      <p className="lede" style={{ marginTop: 0 }}>{guide.intro}</p>
      <p className="zero-entry"><strong>Nothing to type here.</strong> You enter your information once, on the official site.</p>

      <h3>Have this ready</h3>
      <ul className="guide-list">
        {guide.ready.map((item) => <li key={item}>{item}</li>)}
      </ul>

      <p>
        <a className="btn btn-gold guide-cta" href={guide.primaryLink.href} target="_blank" rel="noreferrer"
          onClick={() => {
            // Signed-in artists get "EIN started" on their record; signed out, the server ignores it.
            if (guide.id === "ein") void fetch("/api/ein", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "start", source: "guide" }), keepalive: true }).catch(() => undefined);
          }}>
          {guide.primaryLink.label}
        </a>
        <span className="small" style={{ display: "block", marginTop: 8 }}>{guide.primaryLink.note}. Keep this page open beside it.</span>
      </p>

      {guide.steps.map((step, n) => (
        <div className="guided" key={step.title}>
          <h3>{n + 1}. {step.title}</h3>
          <ul className="guide-list">
            {step.bullets.map((b) => <li key={b}>{b}</li>)}
          </ul>
          {step.link ? (
            <p>
              <a className="btn btn-black guide-cta" href={step.link.href} target="_blank" rel="noreferrer">{step.link.label}</a>
              <span className="small" style={{ display: "block", marginTop: 8 }}>{step.link.note}</span>
            </p>
          ) : null}
          <label className="guide-check">
            <input type="checkbox" checked={done.includes(n)} onChange={(e) => toggle(n, e.target.checked)} />
            Done with this step
          </label>
        </div>
      ))}

      <h3>After you submit</h3>
      <ul className="guide-list">
        {guide.after.map((item) => <li key={item}>{item}</li>)}
      </ul>

      {guide.id === "pro" ? (
        <div className="row" aria-label="Official P.R.O. links">
          {PRO_OFFICIAL_LINKS.map((l) => (
            <a key={l.href} className="btn btn-ghost" href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
          ))}
        </div>
      ) : null}

      <p className="small" role="status">
        {done.length === guide.steps.length
          ? "All steps checked. Save your confirmation letter and you are registered."
          : `${done.length} of ${guide.steps.length} steps checked. Your place is kept on this page only, nothing was sent anywhere.`}
      </p>
    </section>
  );
}

export { GUIDES };
