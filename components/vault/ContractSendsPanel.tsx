import { Signature } from "@phosphor-icons/react/dist/ssr";
import { Badge, Notice, type BadgeTone } from "@/components/ui/primitives";
import { CONTRACT_SENDING_UNAVAILABLE, listESignTemplates } from "@/lib/contracts/templates";
import { checkRegistrationGate } from "@/lib/contracts/policy";
import type { ContractSendRecord } from "@/lib/contracts/send-flow";

/**
 * Vault Contracts: send-for-signature panel (WS10).
 *
 * Shows the sendable templates (split sheet first) with the draft
 * disclaimer, the honest not-switched-on state when no e-sign provider
 * is configured, and the artist's sends with status, signer counts and
 * the registration block reason when the splits gate is blocking.
 * Presentational only: data arrives as props from the server page.
 */

const SEND_TONES: Record<ContractSendRecord["status"], BadgeTone> = {
  pending: "dark",
  signed: "green",
  declined: "red",
  expired: "gold",
  failed: "red",
};

const SEND_LABELS: Record<ContractSendRecord["status"], string> = {
  pending: "Waiting for signatures",
  signed: "Signed",
  declined: "Declined",
  expired: "Expired",
  failed: "Failed",
};

export function ContractSendsPanel({
  sends,
  sendingAvailable,
}: {
  sends: ContractSendRecord[];
  sendingAvailable: boolean;
}) {
  const templates = listESignTemplates();
  return (
    <section aria-label="Send for signature" className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-ink">Send for signature</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Send a split sheet or agreement by email link. Signers do not need an account to sign.
        </p>
      </div>

      {!sendingAvailable && <Notice tone="warn">{CONTRACT_SENDING_UNAVAILABLE}</Notice>}

      <ul className="grid gap-3 sm:grid-cols-3">
        {templates.map((t) => (
          <li key={t.slug} className="rounded-ap border border-line bg-card p-4">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <Signature className="h-4 w-4 text-brand" /> {t.title}
            </p>
            <p className="mt-1 text-xs text-ink-faint">Signers: {t.signerRoles.join(", ")}</p>
            <p className="mt-2 text-xs text-ink-soft">{t.disclaimer}</p>
          </li>
        ))}
      </ul>

      {sends.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-ap border border-line bg-card">
          {sends.map((s) => {
            const gate =
              s.templateSlug === "split-sheet"
                ? checkRegistrationGate({ splitsTotalPercent: s.splitsTotalPercent, signers: s.signers })
                : null;
            return (
              <li key={s.id} className="px-4 py-4">
                <span className="flex flex-wrap items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{s.title}</span>
                    <span className="block text-sm text-ink-faint">
                      {s.signedCount} of {s.totalCount} signed
                      {s.stub ? " · stub send, not a real signature request" : ""}
                    </span>
                  </span>
                  <Badge tone={SEND_TONES[s.status]}>{SEND_LABELS[s.status]}</Badge>
                </span>
                {gate && gate.blocked && s.status !== "signed" && (
                  <p className="mt-2 text-sm text-brand-deep" role="status">
                    Registration is blocked: {gate.reasons.join(" ")}
                  </p>
                )}
                {s.status === "signed" && s.signedPdfUrl && !s.stub && (
                  <p className="mt-2 text-sm text-ink-soft">Signed copy is stored with this contract in your Vault.</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
