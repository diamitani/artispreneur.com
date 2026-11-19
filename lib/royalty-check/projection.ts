export const ROYALTY_STREAMS = [
  { id: "master", name: "Master recording", note: "Eligible distributor-paid uses of the recording." },
  { id: "mechanical", name: "Composition mechanical", note: "Eligible uses of the composition. Use your own statement basis." },
  { id: "performance", name: "Composition performance", note: "PRO-eligible performances. Not every play has the same value." },
  { id: "soundexchange", name: "Recording digital performance", note: "Eligible non-interactive digital performances, not Spotify or Apple Music on-demand streams." },
] as const;
export type RoyaltyStreamId = (typeof ROYALTY_STREAMS)[number]["id"];
export type RoyaltyAssumption = { id: RoyaltyStreamId; monthlyUses: number; ratePerUse: number; ownershipPercent: number };
export type ProjectionInput = { streams: RoyaltyAssumption[]; monthlyGrowthPercent: number; months: number };
const bounded = (n: number, min: number, max: number, label: string) => {
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${label} must be between ${min} and ${max}.`);
};
/** Pure scenario arithmetic, no benchmark rates, lookup, persistence, or claim about royalties owed. */
export function projectRoyalties(input: ProjectionInput) {
  bounded(input.monthlyGrowthPercent, -100, 100, "Monthly growth percent");
  bounded(input.months, 1, 12, "Months");
  if (!Number.isInteger(input.months)) throw new Error("Months must be a whole number.");
  if (input.streams.length !== 4 || new Set(input.streams.map(s => s.id)).size !== 4 || input.streams.some(s => !ROYALTY_STREAMS.some(r => r.id === s.id))) throw new Error("Provide each of the four royalty streams exactly once.");
  const streams = ROYALTY_STREAMS.map(def => {
    const s = input.streams.find(s => s.id === def.id)!;
    bounded(s.monthlyUses, 0, 1e10, `${def.name} monthly uses`);
    bounded(s.ratePerUse, 0, 1000, `${def.name} rate per use`);
    bounded(s.ownershipPercent, 0, 100, `${def.name} share percent`);
    return { ...s, name: def.name, monthlyAmount: s.monthlyUses * s.ratePerUse * s.ownershipPercent / 100 };
  });
  const baselineMonthly = streams.reduce((sum, s) => sum + s.monthlyAmount, 0);
  const monthly = Array.from({ length: input.months }, (_, i) => {
    const factor = (1 + input.monthlyGrowthPercent / 100) ** i;
    return { month: i + 1, amount: baselineMonthly * factor, streams: streams.map(s => ({ id: s.id, amount: s.monthlyAmount * factor })) };
  });
  const total = monthly.reduce((sum, m) => sum + m.amount, 0);
  return {
    modelVersion: "artist-assumptions-v1", currency: "USD", baselineMonthly, total,
    finalMonth: monthly[monthly.length - 1].amount, baselineTotal: baselineMonthly * input.months,
    differenceFromFlat: total - baselineMonthly * input.months, streams, monthly,
    assumptions: input,
    formula: "Month n = sum(monthly eligible uses × USD rate per use × share / 100) × (1 + monthly growth / 100)^(n - 1). Month 1 is the current baseline. Total is the sum of modeled months, not the final month times 12.",
    limitations: "Modeled scenario from your inputs, not a royalty statement, entitlement, recovery estimate, investment return or guaranteed income. Rates are not industry benchmarks. Streams have different eligibility and payout schedules. Do not count the same rights twice. Amounts exclude taxes, fees, recoupment, currency conversion and payment delays. Inputs stay in your browser unless you choose to export or share them.",
  };
}
export function royaltyProjectionCsv(result: ReturnType<typeof projectRoyalties>) {
  const rows = [
    ["Modeled scenario, USD, artist-supplied assumptions, not royalties owed"],
    ["Monthly growth percent", result.assumptions.monthlyGrowthPercent],
    ["Stream", "Monthly eligible uses", "USD per eligible use", "Share percent", "Baseline monthly USD"],
    ...result.streams.map(s => [s.name, s.monthlyUses, s.ratePerUse, s.ownershipPercent, s.monthlyAmount.toFixed(2)]),
    ["Month", ...result.streams.map(s => s.name), "Modeled total USD"],
    ...result.monthly.map(m => [m.month, ...m.streams.map(s => s.amount.toFixed(2)), m.amount.toFixed(2)]),
    ["Total USD", result.total.toFixed(2)], ["Formula", result.formula], ["Limitations", result.limitations],
  ];
  return rows.map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
}
