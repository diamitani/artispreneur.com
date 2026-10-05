"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowSquareOut, Copy, DownloadSimple, Plus, Trash, Warning } from "@phosphor-icons/react";
import { STATE_OFFICES, getStateOffice, operatingAgreementNote } from "@/lib/label/state-offices";
import {
  ENTITY_LABELS,
  FORMATION_DISCLAIMER,
  FORMATION_SERVICES,
  FORMATION_STEPS,
  type EntityKind,
} from "@/lib/label/formation";
import {
  buildBoardConsent,
  buildBylaws,
  buildOperatingAgreement,
  documentFilename,
  validateCorp,
  validateLlc,
  type CorpInputs,
  type LlcInputs,
} from "@/lib/label/governing-docs";
import { cn } from "@/lib/utils";

const FIELD =
  "mt-1 w-full rounded-ap border border-line bg-elevated px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none";
const LABEL = "block text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint";
const MAX_ROWS = 6;

type DocKind = "operating-agreement" | "bylaws" | "board-consent";
type Path = "self" | "service";

interface MemberRow {
  name: string;
  percent: string;
  contribution: string;
}
interface FounderRow {
  name: string;
  shares: string;
  consideration: string;
}

function toNumber(v: string): number {
  const n = Number(v.replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

export function EntityFormation() {
  const [entity, setEntity] = useState<EntityKind>("llc");
  const [stateCode, setStateCode] = useState("");
  const [path, setPath] = useState<Path>("self");
  const [copied, setCopied] = useState(false);

  // shared
  const [companyName, setCompanyName] = useState("");
  const [address, setAddress] = useState("");
  const [agent, setAgent] = useState("");
  const [date, setDate] = useState("");

  // LLC
  const [members, setMembers] = useState<MemberRow[]>([{ name: "", percent: "100", contribution: "" }]);
  const [management, setManagement] = useState<"member" | "manager">("member");
  const [managersText, setManagersText] = useState("");
  const [labelAssets, setLabelAssets] = useState(true);

  // Corp
  const [directorsText, setDirectorsText] = useState("");
  const [president, setPresident] = useState("");
  const [secretary, setSecretary] = useState("");
  const [treasurer, setTreasurer] = useState("");
  const [authorized, setAuthorized] = useState("10,000,000");
  const [parValue, setParValue] = useState("$0.0001");
  const [founders, setFounders] = useState<FounderRow[]>([{ name: "", shares: "", consideration: "" }]);
  const [rofr, setRofr] = useState(true);

  const [doc, setDoc] = useState<DocKind>("operating-agreement");

  const office = stateCode ? getStateOffice(stateCode) : undefined;
  const stateName = office?.name ?? "";
  const names = (txt: string) => txt.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);

  const llcInputs: LlcInputs = useMemo(
    () => ({
      companyName,
      state: stateName,
      principalAddress: address,
      registeredAgent: agent,
      effectiveDate: date,
      management,
      managers: names(managersText),
      members: members.map((m) => ({ name: m.name, percent: toNumber(m.percent), contribution: m.contribution })),
      includeLabelAssets: labelAssets,
    }),
    [companyName, stateName, address, agent, date, management, managersText, members, labelAssets],
  );

  const corpInputs: CorpInputs = useMemo(
    () => ({
      corporationName: companyName,
      state: stateName,
      principalAddress: address,
      registeredAgent: agent,
      incorporationDate: date,
      directors: names(directorsText).map((name) => ({ name })),
      president,
      secretary,
      treasurer,
      authorizedShares: toNumber(authorized) > 0 ? toNumber(authorized) : undefined,
      parValue,
      founders: founders.map((f) => ({ name: f.name, shares: toNumber(f.shares), consideration: f.consideration })),
      includeTransferRestriction: rofr,
    }),
    [companyName, stateName, address, agent, date, directorsText, president, secretary, treasurer, authorized, parValue, founders, rofr],
  );

  const activeDoc: DocKind = entity === "llc" ? "operating-agreement" : doc === "operating-agreement" ? "bylaws" : doc;
  const validation = entity === "llc" ? validateLlc(llcInputs) : validateCorp(corpInputs);
  const text = useMemo(() => {
    if (!validation.ok) return "";
    if (entity === "llc") return buildOperatingAgreement(llcInputs);
    return activeDoc === "board-consent" ? buildBoardConsent(corpInputs) : buildBylaws(corpInputs);
  }, [validation.ok, entity, activeDoc, llcInputs, corpInputs]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = documentFilename(activeDoc, companyName);
    a.click();
    URL.revokeObjectURL(url);
  }

  const steps = FORMATION_STEPS[entity];
  const labels = ENTITY_LABELS[entity];

  return (
    <div className="space-y-8">
      {/* 1. entity */}
      <section aria-labelledby="entity-h" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
        <h2 id="entity-h" className="font-display text-xl font-bold text-ink">1. Choose your entity</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(["llc", "c-corp"] as EntityKind[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={entity === k}
              onClick={() => setEntity(k)}
              className={cn(
                "rounded-ap border p-4 text-left transition-colors",
                entity === k ? "border-brand bg-brand/5" : "border-line bg-elevated hover:border-brand/40",
              )}
            >
              <span className="font-display text-lg font-bold text-ink">{ENTITY_LABELS[k].name}</span>
              <span className="mt-1 block text-sm text-ink-soft">
                {k === "llc"
                  ? "The usual pick for an indie label. Liability protection with simple paperwork. Internal rulebook: operating agreement."
                  : "Pick this mainly if you plan to take outside investors who want shares. More formalities. Internal rulebooks: bylaws + board consent."}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink-soft">
          Not sure?{" "}
          <Link href="/label" className="font-semibold text-brand hover:underline">
            Take the 3-question quiz
          </Link>
          . Most independent labels form as an LLC; a corporation mainly makes sense with outside investors.
        </p>
      </section>

      {/* 2. state */}
      <section aria-labelledby="state-h" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
        <h2 id="state-h" className="font-display text-xl font-bold text-ink">2. Choose your state</h2>
        <label className={LABEL} htmlFor="state">State you are forming in</label>
        <select id="state" className={FIELD} value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
          <option value="">Select a state…</option>
          {STATE_OFFICES.map((s) => (
            <option key={s.code} value={s.code}>{s.name}</option>
          ))}
        </select>
        {office && (
          <div className="mt-4 space-y-2 rounded-ap border border-brand/30 bg-brand/5 p-4 text-sm">
            <p className="text-ink">
              Official filing office for {office.name}:{" "}
              <a href={office.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                Open the {office.name} business filing page <ArrowSquareOut className="h-4 w-4" aria-hidden />
              </a>
            </p>
            {office.status !== "ok" && (
              <p className="flex items-start gap-2 text-ink-soft">
                <Warning className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
                <span>
                  We couldn&apos;t automatically confirm this page ({office.status === "blocked" ? "the site blocks automated checks" : "it was unreachable when we checked"}). If it doesn&apos;t open, search &ldquo;{office.name} Secretary of State business filings&rdquo;.
                </span>
              </p>
            )}
            <p className="text-ink-soft">
              You will file <strong className="text-ink">{labels.filing}</strong>. Fees, forms, and processing times change, so read them on the state page before you pay.
            </p>
            {entity === "llc" && <p className="text-ink-soft">{operatingAgreementNote(office.code)} It is never filed with the state; you keep it with your records.</p>}
          </div>
        )}
      </section>

      {/* 3. path */}
      <section aria-labelledby="path-h" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
        <h2 id="path-h" className="font-display text-xl font-bold text-ink">3. File it yourself or use a service</h2>
        <div className="mt-3 flex gap-2" role="group" aria-label="Filing route">
          {([["self", "File with the state myself"], ["service", "Use a formation service"]] as Array<[Path, string]>).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={path === k}
              onClick={() => setPath(k)}
              className={cn(
                "rounded-ap border px-4 py-2 text-sm font-semibold transition-colors",
                path === k ? "border-brand bg-brand text-white" : "border-line bg-elevated text-ink-soft hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {path === "self" ? (
          <ol className="mt-5 space-y-3">
            {steps.map((s, i) => (
              <li key={s.id} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-bold text-brand" aria-hidden>{i + 1}</span>
                <div>
                  <p className="text-sm font-semibold text-ink">{s.title}</p>
                  <p className="text-sm text-ink-soft">{s.detail}</p>
                  {s.generates && (
                    <a href="#generator" onClick={() => setDoc(s.generates!)} className="mt-1 inline-block text-sm font-semibold text-brand hover:underline">
                      Draft it below ↓
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-5">
            <p className="text-sm text-ink-soft">
              These services can file for you and handle extras like registered agent and compliance. Compare prices and what&apos;s included on their own sites. We&apos;re not affiliated and don&apos;t earn from these links. You&apos;ll still want your governing documents drafted and reviewed (below).
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {FORMATION_SERVICES.map((svc) => (
                <li key={svc.id} className="rounded-ap border border-line bg-elevated p-4">
                  <a href={svc.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                    {svc.name} <ArrowSquareOut className="h-4 w-4" aria-hidden />
                  </a>
                  <p className="mt-1 text-sm text-ink-soft">{svc.bestFor}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 4. generator */}
      <section id="generator" aria-labelledby="gen-h" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
        <h2 id="gen-h" className="font-display text-xl font-bold text-ink">4. Draft your {labels.governing.toLowerCase()}</h2>
        <p className="mt-1 text-sm text-ink-soft">Answer the questions and get a starter document to copy or download. Nothing you type here is sent anywhere or saved.</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL} htmlFor="company">{entity === "llc" ? "LLC legal name" : "Corporation legal name"}</label>
            <input id="company" className={FIELD} value={companyName} onChange={(e) => setCompanyName(e.target.value)} maxLength={120} placeholder={entity === "llc" ? "Night Shift Records LLC" : "Night Shift Music, Inc."} />
          </div>
          <div>
            <label className={LABEL} htmlFor="date">{entity === "llc" ? "Effective date" : "Incorporation date"}</label>
            <input id="date" className={FIELD} value={date} onChange={(e) => setDate(e.target.value)} maxLength={40} placeholder="January 15, 2027" />
          </div>
          <div>
            <label className={LABEL} htmlFor="addr">Principal office address</label>
            <input id="addr" className={FIELD} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} />
          </div>
          <div>
            <label className={LABEL} htmlFor="agent">Registered agent</label>
            <input id="agent" className={FIELD} value={agent} onChange={(e) => setAgent(e.target.value)} maxLength={200} />
          </div>
        </div>

        {entity === "llc" ? (
          <div className="mt-5 space-y-4">
            <fieldset>
              <legend className={LABEL}>Members (owners)</legend>
              <div className="mt-2 space-y-2">
                {members.map((m, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_5.5rem_auto] items-end gap-2 sm:grid-cols-[1fr_6rem_1fr_auto]">
                    <input aria-label={`Member ${idx + 1} name`} className={FIELD} placeholder="Full name" value={m.name} maxLength={120} onChange={(e) => setMembers(members.map((x, j) => (j === idx ? { ...x, name: e.target.value } : x)))} />
                    <input aria-label={`Member ${idx + 1} ownership percent`} className={FIELD} inputMode="decimal" placeholder="%" value={m.percent} maxLength={6} onChange={(e) => setMembers(members.map((x, j) => (j === idx ? { ...x, percent: e.target.value } : x)))} />
                    <input aria-label={`Member ${idx + 1} contribution`} className={cn(FIELD, "col-span-2 sm:col-span-1")} placeholder="Contribution (e.g. $2,000 cash)" value={m.contribution} maxLength={120} onChange={(e) => setMembers(members.map((x, j) => (j === idx ? { ...x, contribution: e.target.value } : x)))} />
                    {members.length > 1 && (
                      <button type="button" aria-label={`Remove member ${idx + 1}`} onClick={() => setMembers(members.filter((_, j) => j !== idx))} className="rounded-ap border border-line p-2 text-ink-soft hover:text-ink">
                        <Trash className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {members.length < MAX_ROWS && (
                <button type="button" onClick={() => setMembers([...members, { name: "", percent: "", contribution: "" }])} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                  <Plus className="h-4 w-4" aria-hidden /> Add a member
                </button>
              )}
            </fieldset>

            <fieldset>
              <legend className={LABEL}>Who runs it?</legend>
              <div className="mt-2 flex flex-wrap gap-4 text-sm text-ink">
                <label className="inline-flex items-center gap-2"><input type="radio" name="mgmt" checked={management === "member"} onChange={() => setManagement("member")} /> The members (member-managed)</label>
                <label className="inline-flex items-center gap-2"><input type="radio" name="mgmt" checked={management === "manager"} onChange={() => setManagement("manager")} /> Appointed managers (manager-managed)</label>
              </div>
              {management === "manager" && (
                <div className="mt-2">
                  <label className={LABEL} htmlFor="managers">Manager name(s), separated by commas</label>
                  <input id="managers" className={FIELD} value={managersText} onChange={(e) => setManagersText(e.target.value)} maxLength={200} />
                </div>
              )}
            </fieldset>

            <label className="flex items-start gap-2 text-sm text-ink">
              <input type="checkbox" className="mt-1" checked={labelAssets} onChange={(e) => setLabelAssets(e.target.checked)} />
              <span>Include a label-assets article (the company owns the label name, masters, and accounts it creates; members list any catalog they contribute)</span>
            </label>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div>
              <label className={LABEL} htmlFor="directors">Director name(s), separated by commas</label>
              <input id="directors" className={FIELD} value={directorsText} onChange={(e) => setDirectorsText(e.target.value)} maxLength={300} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><label className={LABEL} htmlFor="pres">President</label><input id="pres" className={FIELD} value={president} onChange={(e) => setPresident(e.target.value)} maxLength={120} /></div>
              <div><label className={LABEL} htmlFor="sec">Secretary</label><input id="sec" className={FIELD} value={secretary} onChange={(e) => setSecretary(e.target.value)} maxLength={120} /></div>
              <div><label className={LABEL} htmlFor="treas">Treasurer</label><input id="treas" className={FIELD} value={treasurer} onChange={(e) => setTreasurer(e.target.value)} maxLength={120} /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={LABEL} htmlFor="auth">Authorized shares (from your articles)</label><input id="auth" className={FIELD} inputMode="numeric" value={authorized} onChange={(e) => setAuthorized(e.target.value)} maxLength={20} /></div>
              <div><label className={LABEL} htmlFor="par">Par value</label><input id="par" className={FIELD} value={parValue} onChange={(e) => setParValue(e.target.value)} maxLength={20} /></div>
            </div>
            <fieldset>
              <legend className={LABEL}>Founders receiving shares</legend>
              <div className="mt-2 space-y-2">
                {founders.map((f, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_7rem_auto] items-end gap-2 sm:grid-cols-[1fr_8rem_1fr_auto]">
                    <input aria-label={`Founder ${idx + 1} name`} className={FIELD} placeholder="Full name" value={f.name} maxLength={120} onChange={(e) => setFounders(founders.map((x, j) => (j === idx ? { ...x, name: e.target.value } : x)))} />
                    <input aria-label={`Founder ${idx + 1} shares`} className={FIELD} inputMode="numeric" placeholder="Shares" value={f.shares} maxLength={14} onChange={(e) => setFounders(founders.map((x, j) => (j === idx ? { ...x, shares: e.target.value } : x)))} />
                    <input aria-label={`Founder ${idx + 1} consideration`} className={cn(FIELD, "col-span-2 sm:col-span-1")} placeholder="Paid (e.g. $100 total)" value={f.consideration} maxLength={120} onChange={(e) => setFounders(founders.map((x, j) => (j === idx ? { ...x, consideration: e.target.value } : x)))} />
                    {founders.length > 1 && (
                      <button type="button" aria-label={`Remove founder ${idx + 1}`} onClick={() => setFounders(founders.filter((_, j) => j !== idx))} className="rounded-ap border border-line p-2 text-ink-soft hover:text-ink">
                        <Trash className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {founders.length < MAX_ROWS && (
                <button type="button" onClick={() => setFounders([...founders, { name: "", shares: "", consideration: "" }])} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                  <Plus className="h-4 w-4" aria-hidden /> Add a founder
                </button>
              )}
            </fieldset>
            <label className="flex items-start gap-2 text-sm text-ink">
              <input type="checkbox" className="mt-1" checked={rofr} onChange={(e) => setRofr(e.target.checked)} />
              <span>Add a right of first refusal (shareholders must offer shares to the company and each other before selling to an outsider)</span>
            </label>
            <div className="flex gap-2" role="group" aria-label="Document">
              {([["bylaws", "Bylaws"], ["board-consent", "Initial board consent"]] as Array<[DocKind, string]>).map(([k, label]) => (
                <button key={k} type="button" aria-pressed={activeDoc === k} onClick={() => setDoc(k)} className={cn("rounded-ap border px-4 py-2 text-sm font-semibold transition-colors", activeDoc === k ? "border-brand bg-brand text-white" : "border-line bg-elevated text-ink-soft hover:text-ink")}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {!validation.ok && (
          <ul className="mt-5 list-disc space-y-1 rounded-ap border border-line bg-elevated p-4 pl-8 text-sm text-ink-soft" aria-live="polite">
            {!office && <li>Choose your state in step 2.</li>}
            {validation.errors.filter((e) => !/state/i.test(e) || office).map((e) => (<li key={e}>{e}</li>))}
          </ul>
        )}
        {validation.ok && (
          <div className="mt-5">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={copy} className="inline-flex items-center gap-2 rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep">
                <Copy className="h-4 w-4" aria-hidden /> {copied ? "Copied" : "Copy text"}
              </button>
              <button type="button" onClick={download} className="inline-flex items-center gap-2 rounded-ap border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-brand/40">
                <DownloadSimple className="h-4 w-4" aria-hidden /> Download .md
              </button>
              <span className="text-xs text-ink-faint">Paste into Word or Google Docs to format and sign.</span>
            </div>
            <pre className="mt-3 max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-ap border border-line bg-elevated p-4 text-xs leading-relaxed text-ink" tabIndex={0} aria-label="Document preview">{text}</pre>
          </div>
        )}
      </section>

      <p className="rounded-ap border border-line bg-elevated p-4 text-xs leading-relaxed text-ink-faint">{FORMATION_DISCLAIMER}</p>
    </div>
  );
}
