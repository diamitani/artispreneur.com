/** Gemini generation floor approved 2026-11-18. Listing does not prove account quota. */
export const MIN_BUILTIN_GEMINI_GENERATION = 4;
export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
export function allowedBuiltinModel(modelId: string): boolean {
  const normalized = modelId.trim().toLowerCase();
  if (!normalized.includes('gemini')) return true;
  const match = normalized.match(/(?:^|\/)gemini-(\d+)(?:[.\/-]|$)/);
  return Boolean(match && Number(match[1]) >= MIN_BUILTIN_GEMINI_GENERATION);
}
export function assertBuiltinModel(modelId: string): string {
  if (!allowedBuiltinModel(modelId)) throw new Error('Gemini 4 or newer is required. Choose an available model; no older fallback was used.');
  return modelId;
}
