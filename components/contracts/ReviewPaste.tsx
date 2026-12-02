"use client";

import { useMemo, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import RiskFlags from "@/components/contracts/RiskFlags";
import { REVIEW_MAX_CHARS, reviewContractText } from "@/lib/contracts/review";
import { Button } from "@/components/ui/button";

/**
 * Paste a contract someone sent you and get a Green / Yellow / Red scan.
 * Runs entirely in the browser: the text is not saved, not uploaded and not
 * sent to a model.
 */
export default function ReviewPaste() {
  const [text, setText] = useState("");
  const [checked, setChecked] = useState("");
  const review = useMemo(() => (checked ? reviewContractText(checked) : null), [checked]);
  const tooShort = text.trim().split(/\s+/).filter(Boolean).length < 20;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setChecked(text);
        }}
      >
        <label className="block">
          <span className="text-sm font-semibold text-ink">Contract text</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={REVIEW_MAX_CHARS}
            placeholder="Paste the whole agreement, or just the clause you're worried about."
            className="ap-input mt-1.5 min-h-[50vh] w-full font-mono text-[13px] leading-relaxed"
            spellCheck={false}
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={tooShort}>
            <MagnifyingGlass className="h-4 w-4" /> Check this contract
          </Button>
          <span className="text-xs text-ink-faint">{tooShort ? "Paste at least a paragraph." : "Stays in your browser. Nothing is saved or sent."}</span>
        </div>
      </form>

      <section aria-live="polite" aria-label="Review result" className="ap-card p-5 sm:p-6 lg:sticky lg:top-20 lg:self-start">
        {review ? (
          <>
            <h2 className="mb-4 font-display text-xl font-bold text-ink">What we found</h2>
            <RiskFlags review={review} />
            <p className="mt-4 text-xs text-ink-faint">
              Scanned {review.words.toLocaleString()} words for phrases that commonly cost artists money or rights. It flags wording; it does not decide whether a clause is legal or enforceable.
            </p>
          </>
        ) : (
          <div className="py-10 text-center">
            <p className="font-display text-lg font-bold text-ink">Your results show here</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">
              Red means high risk (like giving away your masters forever), yellow means read carefully, green means a standard clause.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
