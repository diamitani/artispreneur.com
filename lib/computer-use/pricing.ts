/** Proposed rates, not enabled or approved for sale. Public vendor prices checked 2026-11-18. */
export const COMPUTER_RATE = {
  id: 'e2b-hobby-2cpu-4gib-v1', vendor: 'e2b', status: 'proposed',
  cpuCount: 2, memoryGiB: 4,
  cpuUsdPerSecond: 0.000014, memoryUsdPerGiBSecond: 0.0000045,
  grossMargin: 0.30, creditUsd: 0.01,
  source: 'https://e2b.dev/pricing', billingSource: 'https://docs.e2b.dev/billing',
} as const;
export const MAX_COMPUTER_SECONDS = 1800;
export function computerCostUsd(seconds: number): number {
  if (!Number.isSafeInteger(seconds) || seconds < 0 || seconds > MAX_COMPUTER_SECONDS) throw new Error('invalid_duration');
  return seconds * (COMPUTER_RATE.cpuCount * COMPUTER_RATE.cpuUsdPerSecond + COMPUTER_RATE.memoryGiB * COMPUTER_RATE.memoryUsdPerGiBSecond);
}
export function computerCreditsForCost(costUsd: number): number {
  if (!Number.isFinite(costUsd) || costUsd < 0) throw new Error('invalid_cost');
  // Round upward, never round vendor cost down before charging.
  return Math.ceil(costUsd / (1 - COMPUTER_RATE.grossMargin) / COMPUTER_RATE.creditUsd - 1e-10);
}
export function quoteComputerTask(maxSeconds: number, additionalCostCapUsd = 0) {
  if (!Number.isSafeInteger(maxSeconds) || maxSeconds < 1 || maxSeconds > MAX_COMPUTER_SECONDS) throw new Error('invalid_duration');
  if (!Number.isFinite(additionalCostCapUsd) || additionalCostCapUsd < 0 || additionalCostCapUsd > 10) throw new Error('invalid_additional_cap');
  const maxCostUsd = computerCostUsd(maxSeconds) + additionalCostCapUsd;
  return { rateId: COMPUTER_RATE.id, status: 'proposed' as const, maxSeconds, maxCostUsd, reservedCredits: computerCreditsForCost(maxCostUsd), additionalCostCapUsd };
}
