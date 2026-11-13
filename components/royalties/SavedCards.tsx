"use client";

/** Saved cards: Stripe Checkout (setup mode) holds the card; we show brand + last 4 only. */
import { useEffect, useState } from "react";
import { CreditCard } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

interface CardRef { id: string; brand: string | null; last4: string | null; exp_month: number | null; exp_year: number | null }

export default function SavedCards() {
  const [cards, setCards] = useState<CardRef[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/secure/card", { cache: "no-store" }).then(async (r) => r.ok && setCards((await r.json()).cards ?? []));
  }, []);
  async function add() {
    setError(null);
    const r = await fetch("/api/secure/card", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.url) window.location.href = j.url;
    else setError(j.error ?? "Couldn't start card setup.");
  }
  return (
    <div className="space-y-3">
      {cards.length === 0 ? <p className="text-sm text-ink-soft">No saved cards.</p> : (
        <ul className="space-y-1 text-sm">
          {cards.map((c) => (
            <li key={c.id} className="flex items-center gap-2"><CreditCard className="h-4 w-4" /> {c.brand ?? "Card"} •••• {c.last4} <span className="text-ink-soft">exp {c.exp_month}/{c.exp_year}</span></li>
          ))}
        </ul>
      )}
      <Button type="button" variant="secondary" onClick={add}>Add a card with Stripe</Button>
      <p className="text-xs text-ink-soft">Your card number goes to Stripe, never to Artispreneur or your agents. Portal fees are paid by you in the live browser; the runner never types card numbers.</p>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
