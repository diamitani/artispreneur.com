/**
 * Keeps an artist's private contracts and uploads off models paid for or shared
 * by Artispreneur. The artist's own AI key is not affected. On unless
 * SHARED_PRIVATE_HOLD=off.
 *
 * Uploads, contract AI, OCR, audio transcription and private-document tools are
 * held by the route they come through. Contract text typed into chat can only
 * be spotted by its wording (looksLikeContract), which is best effort.
 */
export const PRIVATE_HOLD_CODE = "SHARED_MODEL_PRIVACY_HOLD";
export const UPLOAD_HOLD_MESSAGE =
  "To protect your private files, shared AI doesn't read uploads or contracts. Start a new chat without them, or add your own AI key in Settings.";
export const CONTRACT_AI_HOLD_MESSAGE =
  "AI review of your contracts is paused on shared AI to keep them private. The instant check and manual editing still work.";

export function sharedPrivateHoldOn(env: Record<string, string | undefined> = process.env): boolean {
  return env.SHARED_PRIVATE_HOLD !== "off";
}

const MARKERS = [/\bagreement\b/i, /\bhereby\b|\bhereinafter\b|\bwhereas\b/i, /\bshall\b/i, /\b(the )?part(y|ies)\b/i, /\broyalt(y|ies)\b/i,
  /\b(clause|section \d|\d+\.\d+)\b/i, /\b(licens(or|ee)|indemnif\w+|term of this|governing law|warrants?)\b/i, /\bsplit sheet\b|\bwriter'?s share\b|\bnda\b|\bconfidential\b/i];

/** A pasted contract: long, and worded like one. A short question about contracts is not one. */
export function looksLikeContract(text: string): boolean {
  return text.length >= 400 && MARKERS.filter((m) => m.test(text)).length >= 3;
}

/** True when a shared-model chat turn must be refused. */
export function holdsPrivateInput(messages: { content: string; attachmentIds?: string[] }[]): boolean {
  return messages.some((m) => (m.attachmentIds?.length ?? 0) > 0 || looksLikeContract(m.content));
}
