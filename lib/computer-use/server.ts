import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';
import type { ComputerCreditStore } from './meter';
/** Not callable by clients. Requires prepared migration 044, not yet applied. */
export const computerCreditStore: ComputerCreditStore = {
  async reservePaid(userId, taskId, credits) {
    const { data, error } = await createServiceClient().rpc('computer_reserve_paid', { p_user_id: userId, p_task_id: taskId, p_credits: credits });
    if (error || !data || typeof data.allowed !== 'boolean') throw new Error('computer_wallet_unavailable');
    return { allowed: data.allowed, reservationId: data.reservation_id };
  },
  async settlePaid(userId, reservationId, credits, costUsd) {
    const { error } = await createServiceClient().rpc('computer_settle_paid', { p_user_id: userId, p_reservation_id: reservationId, p_charge: credits, p_cost_usd: costUsd });
    if (error) throw new Error('computer_settlement_unavailable');
  },
};
