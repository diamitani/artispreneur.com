/** Format an amount in minor units (cents) as a display price. */
export function formatPrice(amountCents: number, currency = "USD"): string {
  const amount = amountCents / 100;
  const formatted = Number.isInteger(amount)
    ? amount.toFixed(0)
    : amount.toFixed(2);
  if (currency.toUpperCase() === "USD") return `$${formatted}`;
  return `${formatted} ${currency.toUpperCase()}`;
}
