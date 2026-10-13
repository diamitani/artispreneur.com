/** Missing sources are unknown. Only exact complete source reads yield totals. */
export type CountResult = { count: number | null; error: unknown };
export function countOrUnknown(result: CountResult): number | null {
  return result.error || result.count === null || !Number.isFinite(result.count) || result.count < 0 ? null : result.count;
}
export function completeRows<T>(result: CountResult & { data: T[] | null }): boolean {
  return !result.error && result.count !== null && result.data !== null && result.data.length === result.count;
}
export function tokenTotal(result: CountResult & { data: { tokens_used: unknown }[] | null }): number | null {
  if (!completeRows(result) || !result.data || !result.data.every(row => typeof row.tokens_used === "number" && Number.isFinite(row.tokens_used) && row.tokens_used >= 0)) return null;
  return result.data.reduce((sum, row) => sum + (row.tokens_used as number), 0);
}
