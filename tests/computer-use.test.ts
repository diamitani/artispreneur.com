import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computerCostUsd, quoteComputerTask } from '../lib/computer-use/pricing';
import { computerUseGate, reserveComputerTask, settleComputerTask, type ComputerCreditStore } from '../lib/computer-use/meter';
const env = { ARTISPRENEUR_CREDITS_ENABLED: 'true', ARTISPRENEUR_COMPUTER_USE_ENABLED: 'true', ARTISPRENEUR_COMPUTER_RATES_APPROVED: 'true' };
test('proposed compute quote reserves full worst-case duration, rounded once per task', () => {
  assert.equal(computerCostUsd(60), 0.00276);
  assert.equal(quoteComputerTask(60).reservedCredits, 1);
  assert.equal(quoteComputerTask(600).reservedCredits, 4);
  assert.equal(quoteComputerTask(1800).reservedCredits, 12);
  assert.equal(quoteComputerTask(600, .07).reservedCredits, 14);
  for (const n of [0,-1,1801,NaN,Infinity,1.5]) assert.throws(() => quoteComputerTask(n));
  assert.throws(() => quoteComputerTask(60, -1));
});
test('all launch gates are off by default; paid reserve precedes any execution', async () => {
  assert.equal(computerUseGate({}), false);
  assert.equal(computerUseGate({ ...env, ARTISPRENEUR_COMPUTER_RATES_APPROVED: 'false' }), false);
  let calls = 0;
  const store: ComputerCreditStore = { reservePaid: async () => { calls++; return { allowed: false }; }, settlePaid: async () => {} };
  await assert.rejects(reserveComputerTask(store, 'u', 'task_1234', 600, 0, {}), /unavailable/);
  assert.equal(calls, 0);
  await assert.rejects(reserveComputerTask(store, 'u', 'task_1234', 600, 0, env), /insufficient_paid/);
});
test('settlement refunds unused hold, retains unknown costs and rejects uncovered cost', async () => {
  const charges: number[] = [];
  const store: ComputerCreditStore = { reservePaid: async () => ({ allowed: true, reservationId: 'r' }), settlePaid: async (_u,_r,c) => { charges.push(c); } };
  const task = await reserveComputerTask(store, 'u', 'task_1234', 600, 0, env);
  assert.equal(task.reservedCredits, 4);
  assert.equal((await settleComputerTask(store, task, undefined)).settled, false);
  await assert.rejects(settleComputerTask(store, task, .1), /overrun/);
  await assert.rejects(settleComputerTask(store, task, NaN), /invalid_cost/);
  assert.equal(charges.length, 0);
  await settleComputerTask(store, task, computerCostUsd(60));
  assert.deepEqual(charges, [1]);
});
test('paid computer SQL is restricted and never reuses grant-funded model reservations', async () => {
  const { readFileSync } = await import('node:fs');
  const sql = readFileSync('supabase/migrations/044_computer_paid_meter.sql','utf8');
  assert.match(sql, /paid_credits < p_credits/);
  assert.match(sql, /duplicate_task/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /from public,anon,authenticated/);
  assert.doesNotMatch(sql, /public\.credits_reserve\(/);
});
