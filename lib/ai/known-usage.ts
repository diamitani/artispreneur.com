/** Unknown or failed streams retain their conservative reservation. */
export function knownUsageTotal(failed: boolean, usage: { inputTokens?: number; outputTokens?: number } | undefined): number | undefined {
  if (failed || !Number.isSafeInteger(usage?.inputTokens) || !Number.isSafeInteger(usage?.outputTokens)) return undefined;
  const input = usage!.inputTokens!, output = usage!.outputTokens!;
  const total = input + output;
  return input >= 0 && output >= 0 && Number.isSafeInteger(total) ? total : undefined;
}
