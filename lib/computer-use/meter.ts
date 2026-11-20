import { computerCreditsForCost, quoteComputerTask } from './pricing';

export interface ComputerCreditStore {
  // Implementation must atomically deduct PAID credits only, and persist a unique task key.
  reservePaid(userId: string, taskId: string, credits: number): Promise<{ allowed: boolean; reservationId?: string }>;
  // Idempotent, ownership-checked, capped settlement; unknown cost MUST leave hold intact.
  settlePaid(userId: string, reservationId: string, credits: number, costUsd: number): Promise<void>;
}
export function computerUseGate(env: Record<string, string | undefined> = process.env) {
  return env.ARTISPRENEUR_CREDITS_ENABLED === 'true' &&
    env.ARTISPRENEUR_COMPUTER_USE_ENABLED === 'true' &&
    env.ARTISPRENEUR_COMPUTER_RATES_APPROVED === 'true';
}
/** Internal foundation only. No provider adapter or public start endpoint exists. */
export async function reserveComputerTask(store: ComputerCreditStore, userId: string, taskId: string, maxSeconds: number, additionalCostCapUsd = 0, env: Record<string, string | undefined> = process.env) {
  if (!computerUseGate(env)) throw new Error('computer_use_unavailable');
  if (!userId || !/^[a-zA-Z0-9_-]{8,100}$/.test(taskId)) throw new Error('invalid_task');
  const quote = quoteComputerTask(maxSeconds, additionalCostCapUsd);
  const hold = await store.reservePaid(userId, taskId, quote.reservedCredits);
  if (!hold.allowed || !hold.reservationId) throw new Error('insufficient_paid_credits');
  return { ...quote, userId, taskId, reservationId: hold.reservationId };
}
export async function settleComputerTask(store: ComputerCreditStore, task: Awaited<ReturnType<typeof reserveComputerTask>>, actualCostUsd: number | undefined) {
  if (actualCostUsd === undefined) return { settled: false, reason: 'cost_unverified' };
  const credits = computerCreditsForCost(actualCostUsd);
  if (actualCostUsd > task.maxCostUsd + 1e-10 || credits > task.reservedCredits) throw new Error('computer_budget_overrun_reconcile');
  await store.settlePaid(task.userId, task.reservationId, credits, actualCostUsd);
  return { settled: true, chargedCredits: credits };
}
