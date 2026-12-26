import { ROSTER_SCOPES, SCOPE_COPY, type RosterScope } from "@/lib/roster/model";

/** The three things an artist can share, each with what it does and does not show. */
export function ScopePicker({ value, onChange, disabled }: { value: RosterScope[]; onChange: (next: RosterScope[]) => void; disabled?: boolean }) {
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-3 text-sm font-semibold text-ink">Choose what to share</legend>
      {ROSTER_SCOPES.map((scope) => {
        const copy = SCOPE_COPY[scope];
        const on = value.includes(scope);
        return (
          <label key={scope} className={`flex cursor-pointer items-start gap-3 rounded-ap border p-4 transition ${on ? "border-brand bg-muted/50" : "border-line bg-card hover:border-ink/30"}`}>
            <input
              type="checkbox"
              checked={on}
              onChange={() => onChange(on ? value.filter((s) => s !== scope) : [...value, scope])}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--ap-brand)]"
            />
            <span className="min-w-0 text-sm">
              <span className="block font-semibold text-ink">{copy.label}</span>
              <span className="mt-1 block text-ink-soft">{copy.shares}</span>
              <span className="mt-1 block text-ink-faint">{copy.never}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
