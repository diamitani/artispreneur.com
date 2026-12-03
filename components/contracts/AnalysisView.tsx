import { CheckCircle, Scales, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { RiskPill } from "@/components/contracts/RiskFlags";
import { ATTORNEY_NOTICE } from "@/lib/contracts/review";
import { overallLevel, type ContractAnalysis } from "@/lib/contracts/analysis";
import { cn } from "@/lib/utils";

const DOT = { red: "bg-brand", yellow: "bg-gold", green: "bg-success" } as const;
const SOURCE_LABEL: Record<ContractAnalysis["source"], string> = {
  pasted: "pasted text",
  contract: "this contract's text",
  pdf: "the PDF text",
  docx: "the Word file",
  text: "the text file",
  ocr: "a photo/scan read by OCR (check names and numbers against the original)",
};

function Verified({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
      <CheckCircle className="h-3.5 w-3.5" weight="fill" /> Found in the text
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold-ink">
      <WarningCircle className="h-3.5 w-3.5" weight="fill" /> Couldn’t verify: check it by hand
    </span>
  );
}

function Quote({ children }: { children: string }) {
  return <blockquote className="mt-2 border-l-2 border-line pl-3 text-xs italic leading-relaxed text-ink-soft">“{children}”</blockquote>;
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{title}</h3>
      {children}
    </section>
  );
}

/** A finished AI analysis: what it says, the money, who gets what, risks with quotes, what's missing, what to ask. */
export default function AnalysisView({ analysis: a }: { analysis: ContractAnalysis }) {
  const level = overallLevel(a);
  const order = ["red", "yellow", "green"] as const;
  const risks = order.flatMap((l) => a.risks.filter((r) => r.item.level === l));
  const unverified = [...a.money, ...a.rights, ...a.risks].filter((x) => !x.verified).length;
  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <RiskPill level={level} />
          <span className="text-sm font-semibold text-ink">{a.documentType}</span>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-ink">{a.summary}</p>
        {a.term && (
          <p className="mt-2 text-sm text-ink-soft">
            <span className="font-semibold text-ink">Term: </span>
            {a.term}
          </p>
        )}
      </div>

      {a.parties.length > 0 && (
        <Block title="Who’s who">
          <ul className="grid gap-2 sm:grid-cols-2">
            {a.parties.map((p, i) => (
              <li key={`${p.name}-${i}`} className="rounded-ap border border-line bg-muted px-3 py-2 text-sm">
                <span className="font-semibold text-ink">{p.name}</span>
                <span className="text-ink-soft"> · {p.role}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {a.money.length > 0 && (
        <Block title="Money">
          <ul className="space-y-2">
            {a.money.map(({ item, verified }, i) => (
              <li key={i} className="rounded-ap border border-line bg-card p-3">
                <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold text-ink">{item.item}</span>
                  <span className="font-display text-base font-bold text-ink">{item.amount}</span>
                </p>
                <Quote>{item.quote}</Quote>
                <p className="mt-1.5"><Verified ok={verified} /></p>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {a.rights.length > 0 && (
        <Block title="Rights and who holds them">
          <ul className="space-y-2">
            {a.rights.map(({ item, verified }, i) => (
              <li key={i} className="rounded-ap border border-line bg-card p-3 text-sm">
                <p className="text-ink"><span className="font-semibold">{item.what}</span><span className="text-ink-soft"> · {item.who}</span></p>
                <Quote>{item.quote}</Quote>
                <p className="mt-1.5"><Verified ok={verified} /></p>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {risks.length > 0 && (
        <Block title="What to watch">
          <ul className="space-y-3">
            {risks.map(({ item, verified }, i) => (
              <li key={i} className="rounded-ap border border-line bg-card p-4">
                <p className="flex items-start gap-2 text-sm font-semibold text-ink">
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", DOT[item.level])} aria-hidden="true" />
                  <span><span className="sr-only">{item.level} risk: </span>{item.title}</span>
                </p>
                <p className="mt-1 pl-4 text-sm text-ink-soft">{item.why}</p>
                <p className="mt-1 pl-4 text-sm text-ink"><span className="font-semibold">Ask for: </span>{item.askFor}</p>
                <div className="pl-4">
                  <Quote>{item.quote}</Quote>
                  <p className="mt-1.5"><Verified ok={verified} /></p>
                </div>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {a.missing.length > 0 && (
        <Block title="Missing from this contract">
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink">{a.missing.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </Block>
      )}

      {a.questions.length > 0 && (
        <Block title="Ask the other side">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-ink">{a.questions.map((q, i) => <li key={i}>{q}</li>)}</ol>
        </Block>
      )}

      {a.attorneyRecommended && (
        <p className="flex items-start gap-2 rounded-ap border border-[#f1dc8a] bg-gold-soft px-3 py-2.5 text-xs leading-relaxed text-ink">
          <Scales className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" weight="fill" />
          <span><span className="font-semibold">Attorney review recommended. </span>{ATTORNEY_NOTICE}</span>
        </p>
      )}

      <p className="text-xs leading-relaxed text-ink-faint">
        Read {a.words.toLocaleString()} words from {SOURCE_LABEL[a.source]}
        {a.truncated ? " (the first part: the text was too long to read in full)" : ""}. Every quote and amount was checked against the text
        {unverified > 0 ? `; ${unverified} couldn’t be verified and are marked` : ""}. AI analysis, {new Date(a.analyzedAt).toLocaleDateString()}. It explains risk; it does not decide what is legal or enforceable.
      </p>
    </div>
  );
}
