"use client";
import { useEffect, useMemo, useState } from "react";
import {
  EMPTY_INTAKE, NO_PERMISSIONS, PERMISSION_SCOPES, autofillReady, buildPacket,
  destinationFor, einGuidedSteps, grantPermissions, idempotencyKey, proGuidance,
  revokePermissions, toArtistProfile, validateIntake,
  type PermissionGrant, type Permissions, type RegisterIntake, type WorkflowStatus,
} from "@/lib/register-business/intake";
import { DESKS, ORDER_TIMELINE } from "@/lib/register-business/order-desk";
import GuidedSetup from "./GuidedSetup";
import { GUIDES } from "@/lib/register-business/guided";
import "./register-wizard.css";

const DRAFT_KEY = "artispreneur-register-business-draft-v1";
const STEPS = ["Path", "Your details", "Permissions", "Review and go"];
const STATUS_FLOW: WorkflowStatus[] = ["intake", "permission", "ready", "automation_filling", "needs_artist_review", "submitted_by_artist", "confirmation_capture", "workspace_update"];

export default function RegisterWizard() {
  const [view, setView] = useState<"ein" | "pro" | "autofill">("ein");
  const [step, setStep] = useState(0);
  const [intake, setIntake] = useState<RegisterIntake>(EMPTY_INTAKE);
  const [scopes, setScopes] = useState<Permissions>(NO_PERMISSIONS);
  const [grant, setGrant] = useState<PermissionGrant | null>(null);
  const [status, setStatus] = useState<WorkflowStatus>("intake");
  const [message, setMessage] = useState("");
  const [runUrl, setRunUrl] = useState("");
  const [copied, setCopied] = useState("");
  const [guidedDone, setGuidedDone] = useState<number[]>([]);

  // Autosave and resume. Draft holds intake answers only; validation rejects secrets.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.intake) setIntake({ ...EMPTY_INTAKE, ...d.intake });
        if (d.scopes) setScopes(d.scopes);
        if (d.step) setStep(d.step);
        setMessage("Draft resumed from this device.");
      }
    } catch { /* fresh start */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ intake, scopes, step })); } catch { /* storage unavailable */ }
  }, [intake, scopes, step]);

  const errors = useMemo(() => validateIntake(intake), [intake]);
  const errFor = (f: string) => errors.find((e) => e.field === f)?.message;
  const packet = useMemo(() => buildPacket(intake, grant), [intake, grant]);
  const set = (f: keyof RegisterIntake, v: string) => setIntake((i) => ({ ...i, [f]: v }));

  const field = (label: string, f: keyof RegisterIntake, opts: { type?: string; autoComplete?: string } = {}) => (
    <div>
      <label htmlFor={`rw-${f}`}>{label}</label>
      <input id={`rw-${f}`} type={opts.type ?? "text"} autoComplete={opts.autoComplete} value={String(intake[f])}
        onChange={(e) => set(f, e.target.value)} aria-invalid={Boolean(errFor(f))} />
      {errFor(f) && step > 1 ? <p className="err" role="alert">{errFor(f)}</p> : null}
    </div>
  );
  const select = (label: string, f: keyof RegisterIntake, options: [string, string][]) => (
    <div>
      <label htmlFor={`rw-${f}`}>{label}</label>
      <select id={`rw-${f}`} value={String(intake[f])} onChange={(e) => set(f, e.target.value)}>
        <option value="">Select</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {errFor(f) && step > 1 ? <p className="err" role="alert">{errFor(f)}</p> : null}
    </div>
  );

  async function createAutofillPlan() {
    const g = grant ?? grantPermissions(scopes, new Date());
    setGrant(g);
    const check = autofillReady(intake, g, new Date());
    if (!check.ready) { setStatus("failed_recoverable"); setMessage(check.blockers.join(" ")); return; }
    setStatus("automation_filling");
    setMessage("Creating your automation plan. The browser fills non-sensitive fields, then stops for your review. Nothing is submitted for you.");
    try {
      const { destination, purpose } = destinationFor(intake);
      const res = await fetch("/api/royalties/runs", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ destination, purpose, profile: toArtistProfile(intake), idempotencyKey: idempotencyKey(intake) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setStatus("guided_fallback");
        setMessage("Sign in to launch autofill. Your packet is preserved below and guided setup works right now, no restart.");
        return;
      }
      if (!res.ok) {
        setStatus("guided_fallback");
        setMessage(`${data.error ?? "Autofill could not start."} Guided setup is ready below with the same answers.`);
        return;
      }
      setRunUrl(data.run?.review_url ?? "");
      setStatus("needs_artist_review");
      setMessage("Plan created. Open the review page, confirm the exact fields, then watch the browser fill and stop for your submit tap.");
    } catch {
      setStatus("guided_fallback");
      setMessage("Network problem. Your intake is saved on this device. Guided setup below uses the same answers.");
    }
  }

  function downloadPacket() {
    const blob = new Blob([packet], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `register-your-business-${intake.path}-packet.txt`; a.click();
    URL.revokeObjectURL(url);
  }
  async function copy(text: string, label: string) {
    try { await navigator.clipboard.writeText(text); setCopied(label); } catch { setCopied(""); }
  }

  if (view !== "autofill") {
    return (
      <main className="rw">
        <div className="wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo" src="/artispreneur-logo.png" alt="Artispreneur logo, a red A inside a gold laurel wreath" />
          <h1>Register your <span className="red">business</span> today</h1>
          <p className="lede">Free E.I.N. and P.R.O. setup. Read the short guide, tap the official link, and enter your information once, on the official site. No forms here, no typing anything twice.</p>
          <div className="guide-tabs" role="tablist" aria-label="Choose your setup">
            <button type="button" role="tab" aria-selected={view === "ein"} className={view === "ein" ? "on" : ""} onClick={() => setView("ein")}>Get an E.I.N.</button>
            <button type="button" role="tab" aria-selected={view === "pro"} className={view === "pro" ? "on" : ""} onClick={() => setView("pro")}>Join a P.R.O.</button>
          </div>
          <GuidedSetup key={view} guide={GUIDES[view]} />
          <section className="card autofill-teaser" aria-label="Autofill alternative">
            <h2>Want the form filled for you instead?</h2>
            <p className="small">Optional. Autofill does ask for your details here, with separate permissions, then fills the official form and stops for your review. You always tap submit. Guided setup above needs none of that.</p>
            <button type="button" className="btn btn-ghost" onClick={() => setView("autofill")}>Use autofill instead</button>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="rw">
      <div className="wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/artispreneur-logo.png" alt="Artispreneur logo, a red A inside a gold laurel wreath" />
        <h1>Register your <span className="red">business</span> today</h1>
        <p className="lede">Autofill is the optional path. Answer here once, grant only the permissions you choose, and the browser fills the official form and stops for your review. You always tap submit.</p>
        <p><button type="button" className="btn btn-ghost" onClick={() => setView("ein")}>Back to guided setup, no typing here</button></p>
        <div className="progress" aria-label="Progress">
          {STEPS.map((s, n) => <span key={s} className={n <= step ? "on" : ""}>{n + 1}. {s}</span>)}
        </div>
        {message ? <p role="status"><strong>{message}</strong></p> : null}

        {step === 0 && (
          <section className="card" aria-label="Choose your path">
            <h2>What are we registering?</h2>
            <button type="button" className="choice" aria-pressed={intake.path === "ein"} onClick={() => set("path", "ein")}>
              <strong>EIN registration</strong>Free from the IRS. Needed for a business bank account and clean taxes.
            </button>
            <button type="button" className="choice" aria-pressed={intake.path === "pro"} onClick={() => set("path", "pro")}>
              <strong>P.R.O. registration</strong>ASCAP, BMI, SESAC or SOCAN, so performance royalties have somewhere to land.
            </button>
            {intake.path === "ein" && (
              <>
                <h2 style={{ marginTop: 24 }}>How do you want to do it?</h2>
                <button type="button" className="choice" aria-pressed={intake.mode === "guided"} onClick={() => set("mode", "guided")}>
                  <strong>Guided setup</strong>You drive the official IRS site. We sit beside you with the exact answer for every screen, copy buttons and checkpoints.
                </button>
                <button type="button" className="choice" aria-pressed={intake.mode === "autofill"} onClick={() => set("mode", "autofill")}>
                  <strong>Autofill for me</strong>With your permission, the browser fills the official form, then stops. You review every field and tap submit. If anything fails, guided setup takes over with the same answers.
                </button>
              </>
            )}
            <div className="row"><button type="button" className="btn btn-gold" onClick={() => { setStep(1); setStatus("intake"); }}>Continue</button></div>
          </section>
        )}

        {step === 1 && (
          <section className="card" aria-label="Your details">
            <h2>Your details</h2>
            <p className="small">Never enter an SSN, tax ID, bank login or password in this wizard. You type those only on the official site.</p>
            <div className="grid">
              {field("Legal first name", "legalFirstName", { autoComplete: "given-name" })}
              {field("Legal last name", "legalLastName", { autoComplete: "family-name" })}
              {field("Stage name (optional)", "stageName")}
              {field("Email", "email", { type: "email", autoComplete: "email" })}
              {field("Phone", "phone", { type: "tel", autoComplete: "tel" })}
              {field("Address", "addressLine1", { autoComplete: "street-address" })}
              {field("City", "city")} {field("State or region", "region")}
              {field("ZIP or postal code", "postalCode")} {field("Country", "country")}
            </div>
            {intake.path === "ein" ? (
              <div className="grid" style={{ marginTop: 16 }}>
                {select("Entity type", "entityType", [["sole_proprietor", "Sole proprietor"], ["single_member_llc", "Single member LLC"], ["multi_member_llc", "Multi member LLC"], ["corporation", "Corporation"], ["partnership", "Partnership"], ["nonprofit", "Nonprofit"], ["unsure", "Not sure yet"]])}
                {field("Legal business name", "businessName")}
                {field("Formation state", "formationState")}
                {select("State formation complete?", "formationComplete", [["yes", "Yes"], ["no", "No"], ["not_required", "Not required for my entity"], ["unsure", "Not sure"]])}
                {select("Does this entity already have an EIN?", "existingEin", [["no", "No"], ["yes", "Yes"], ["unsure", "Not sure"]])}
                {select("Reason for applying", "reason", [["started_new_business", "Started a new business"], ["banking", "Banking purposes"], ["hired_employees", "Hired employees"], ["changed_organization", "Changed organization type"], ["other", "Other"]])}
                {field("Principal business activity", "activity")}
                {select("Employees expected?", "employeesExpected", [["no", "No"], ["yes", "Yes"], ["unsure", "Not sure"]])}
                {field("Business start date", "startDate", { type: "date" })}
              </div>
            ) : (
              <div className="grid" style={{ marginTop: 16 }}>
                {select("Your role", "proRole", [["writer", "Songwriter"], ["publisher", "Publisher"], ["both", "Writer and publisher"]])}
                {select("P.R.O.", "proChoice", [["ascap", "ASCAP"], ["bmi", "BMI"], ["sesac", "SESAC (invitation only)"], ["socan", "SOCAN (Canada)"], ["undecided", "Help me choose"]])}
                {select("Existing P.R.O. membership?", "existingMembership", [["no", "No"], ["yes", "Yes"], ["unsure", "Not sure"]])}
                {select("Catalog readiness", "catalogReady", [["released", "Released music"], ["unreleased", "Unreleased music ready"], ["none", "No catalog yet"]])}
                {field("Publisher name (if publisher)", "publisherName")}
              </div>
            )}
            {intake.path === "pro" ? <p className="small">{proGuidance(intake.proChoice)}</p> : null}
            <div className="row">
              <button type="button" className="btn btn-ghost" onClick={() => setStep(0)}>Back</button>
              <button type="button" className="btn btn-gold" onClick={() => { setStep(2); setStatus("permission"); }}>Continue to permissions</button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="card" aria-label="Permissions">
            <h2>Your permissions, your call</h2>
            <p className="small">Each permission is separate. Grants expire in 24 hours and you can revoke them here at any time. Guided setup needs no automation permission.</p>
            {PERMISSION_SCOPES.map((s) => (
              <div className="perm" key={s.id}>
                <input id={`perm-${s.id}`} type="checkbox" checked={scopes[s.id]}
                  onChange={(e) => setScopes((p) => ({ ...p, [s.id]: e.target.checked }))} />
                <div>
                  <label htmlFor={`perm-${s.id}`}>{s.label}</label>
                  <p className="small" style={{ margin: 0 }}>{s.detail} <strong>Needed for: {s.requiredFor}.</strong></p>
                </div>
              </div>
            ))}
            {grant && !grant.revokedAt ? (
              <p className="small">Active grant until {new Date(grant.expiresAt).toLocaleString()}.{" "}
                <button type="button" className="btn btn-ghost" onClick={() => { setGrant(revokePermissions(grant, new Date())); setMessage("Permissions revoked. Guided setup and your packet still work."); }}>Revoke all</button>
              </p>
            ) : null}
            <div className="row">
              <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>Back</button>
              <button type="button" className="btn btn-gold" onClick={() => { setGrant(grantPermissions(scopes, new Date())); setStep(3); setStatus("ready"); }}>Save permissions and review</button>
            </div>
          </section>
        )}

        {step === 3 && (
          <>
            <section className="card dark" aria-label="Status">
              <h2>{intake.path === "ein" ? (intake.mode === "guided" ? "Guided EIN setup" : "EIN autofill, you submit") : "P.R.O. registration"}</h2>
              <div className="status" aria-label="Workflow status">
                {STATUS_FLOW.map((s) => <span key={s} className={s === status ? "on" : ""}>{s.replace(/_/g, " ")}</span>)}
                {status === "guided_fallback" ? <span className="on">guided fallback</span> : null}
              </div>
              {errors.length ? (
                <div><p><strong>Fix these before launch:</strong></p><ul>{errors.map((e, n) => <li key={n}>{e.field}: {e.message}</li>)}</ul></div>
              ) : <p>Answers validated. No secrets in this intake. The official site gets only what you approved.</p>}
              <div className="row">
                {intake.path === "ein" && intake.mode === "autofill" ? (
                  <button type="button" className="btn btn-gold" disabled={errors.length > 0} onClick={createAutofillPlan}>Autofill for me</button>
                ) : null}
                {intake.path === "pro" ? (
                  <button type="button" className="btn btn-gold" disabled={errors.length > 0} onClick={createAutofillPlan}>Create my P.R.O. plan</button>
                ) : null}
                <button type="button" className="btn btn-ghost" style={{ color: "inherit", borderColor: "currentColor" }}
                  onClick={() => { set("mode", "guided"); setStatus("guided_fallback"); setMessage("Guided setup, same answers, no restart."); }}>
                  Switch to guided setup
                </button>
                <button type="button" className="btn btn-ghost" style={{ color: "inherit", borderColor: "currentColor" }} onClick={downloadPacket}>Download packet</button>
                <button type="button" className="btn btn-ghost" style={{ color: "inherit", borderColor: "currentColor" }} onClick={() => window.print()}>Print packet</button>
              </div>
              {runUrl ? <p><a href={runUrl} style={{ color: "inherit", fontWeight: 700 }}>Open your review page</a></p> : null}
              {intake.path === "pro" ? <p className="small">{proGuidance(intake.proChoice)} Tax ID is added only in the secure form or typed by you during takeover, never in this wizard.</p> : null}
            </section>

            {intake.path === "ein" && (
              <section className="card" aria-label="Guided IRS screens">
                <h2>Side by side with the IRS site</h2>
                <p className="small">Open the official IRS EIN assistant in another tab, then work down this list. Copy each exact answer. Check off every screen.</p>
                <p><a className="btn btn-black" href="https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online" target="_blank" rel="noreferrer">Open the official IRS EIN page</a></p>
                {einGuidedSteps(intake).map((s, n) => (
                  <div className="guided" key={s.screen}>
                    <h3>{n + 1}. {s.screen}</h3>
                    <p>{s.instruction}</p>
                    <p className="answer">{s.answer}</p>
                    <div className="row" style={{ marginTop: 10 }}>
                      <button type="button" className="btn btn-ghost" onClick={() => copy(s.answer, s.screen)}>{copied === s.screen ? "Copied" : "Copy answer"}</button>
                      <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <input type="checkbox" style={{ width: 22, height: 22, minHeight: 22 }} checked={guidedDone.includes(n)}
                          onChange={(e) => setGuidedDone((d) => e.target.checked ? [...d, n] : d.filter((x) => x !== n))} />
                        {s.checkpoint}
                      </label>
                    </div>
                  </div>
                ))}
                <p className="small">After you submit, save the IRS confirmation letter, then open the business bank account, then finish P.R.O. registration.</p>
              </section>
            )}

            <section className="card" aria-label="Your order">
              <h2>Your order, handled by the agent team</h2>
              <p className="small">Service, order, intake, run, deliverable, receipt. Agents are the order desk behind it. You only act when it says needs your review.</p>
              <ol>
                {ORDER_TIMELINE.map((t) => (
                  <li key={t.status}><strong>{t.label}</strong> <span className="small">handled by {DESKS[t.desk].name.toLowerCase()}</span></li>
                ))}
              </ol>
            </section>

            <section className="card" aria-label="Your packet">
              <h2>Your registration packet</h2>
              <pre>{packet}</pre>
              <div className="row">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>Back</button>
                <button type="button" className="btn btn-black" onClick={() => copy(packet, "packet")}>{copied === "packet" ? "Copied" : "Copy packet"}</button>
                <button type="button" className="btn btn-gold" onClick={downloadPacket}>Download packet</button>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
