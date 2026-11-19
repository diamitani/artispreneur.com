/** Gemini4+ with exact3.8 Flash cost-saving exception approved 2026-11-18. Listing does not prove account quota. */
export const MIN_BUILTIN_GEMINI_GENERATION = 4;
export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
export function allowedBuiltinModel(modelId: string): boolean {
  const normalized = modelId.trim().toLowerCase();
  if (!normalized.includes('gemini')) return true;
  if (normalized === 'google/gemini-3.8-flash' || normalized === 'gemini-3.8-flash') return true;
  const match = normalized.match(/(?:^|\/)gemini-(\d+)(?:[.\/-]|$)/);
  return Boolean(match && Number(match[1]) >= MIN_BUILTIN_GEMINI_GENERATION);
}
export function assertBuiltinModel(modelId: string): string {
  if (!allowedBuiltinModel(modelId)) throw new Error('Choose Gemini 3.8 Flash or Gemini 4 or newer. Choose an available model; no older fallback was used.');
  return modelId;
}
