/**
 * Turn the chat's text turns + attachment ids into AI SDK model messages.
 * Images and scanned PDFs on the latest user turn go to the model as bytes
 * (image / file parts); DOCX, CSV, TXT and text-layer PDFs go as wrapped,
 * clearly-marked text. Older turns get short excerpts so long chats don't
 * resend every file.
 */
import type { ModelMessage } from "ai";
import {
  MAX_ATTACHMENTS_PER_REQUEST,
  MAX_MODEL_BINARY_BYTES,
  acceptsPdf,
  isVisionModel,
  needsBinary,
  planAttachmentParts,
  type ModelUserPart,
  type ReadyAttachment,
} from "./attachments";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  attachmentIds?: string[];
}

/** Attachment ids the request may load: newest turns first, capped per request. */
export function requestAttachmentIds(turns: ChatTurn[]): string[] {
  const ids: string[] = [];
  for (let i = turns.length - 1; i >= 0 && ids.length < MAX_ATTACHMENTS_PER_REQUEST; i--) {
    for (const id of turns[i].attachmentIds ?? []) {
      if (!ids.includes(id) && ids.length < MAX_ATTACHMENTS_PER_REQUEST) ids.push(id);
    }
  }
  return ids;
}

function lastUserIndex(turns: ChatTurn[]): number {
  for (let i = turns.length - 1; i >= 0; i--) if (turns[i].role === "user") return i;
  return -1;
}

/** What the latest user turn needs from the model: sight for images, PDF input for scans. */
export function currentTurnNeeds(turns: ChatTurn[], rows: Map<string, ReadyAttachment>): { image: boolean; pdf: boolean } {
  const i = lastUserIndex(turns);
  const atts = i < 0 ? [] : (turns[i].attachmentIds ?? []).map((id) => rows.get(id)).filter((a): a is ReadyAttachment => Boolean(a));
  return {
    image: atts.some((a) => a.kind === "image"),
    pdf: atts.some((a) => a.kind === "pdf" && needsBinary(a)),
  };
}

/**
 * On the paid gateway the model can be switched for one turn: when the
 * latest turn carries an image (or a scanned PDF) the default model can't
 * read, use the vision model instead. BYOK and free-pool routes keep their
 * model; the attachment becomes an honest note there instead.
 */
export function pickModelForAttachments(
  modelId: string,
  needs: { image: boolean; pdf: boolean },
  visionModel: string,
): string {
  const ok = (id: string) => (!needs.image || isVisionModel(id)) && (!needs.pdf || acceptsPdf(id));
  if (ok(modelId)) return modelId;
  return ok(visionModel) ? visionModel : modelId;
}

/** A label for the saved conversation when the artist sends files with no text. */
export function attachmentOnlyText(names: string[]): string {
  return names.length ? `[Attached: ${names.join(", ")}]` : "";
}

export async function toModelMessages(
  turns: ChatTurn[],
  rows: Map<string, ReadyAttachment & { storagePath?: string }>,
  opts: { modelId: string; download: (a: ReadyAttachment & { storagePath?: string }) => Promise<Uint8Array> },
): Promise<{ messages: ModelMessage[]; sentBinaryIds: string[]; attachmentIds: string[] }> {
  const current = lastUserIndex(turns);
  const canSee = isVisionModel(opts.modelId);
  const canReadPdf = acceptsPdf(opts.modelId);
  const sentBinaryIds: string[] = [];
  const attachmentIds: string[] = [];
  const messages: ModelMessage[] = [];
  for (let i = 0; i < turns.length; i++) {
    const t = turns[i];
    const atts = (t.attachmentIds ?? []).map((id) => rows.get(id)).filter((a): a is ReadyAttachment & { storagePath?: string } => Boolean(a));
    if (t.role === "assistant" || atts.length === 0) {
      if (t.content.trim()) messages.push({ role: t.role, content: t.content });
      continue;
    }
    attachmentIds.push(...atts.map((a) => a.id));
    const plan = planAttachmentParts(atts, { current: i === current, canSee, canReadPdf, binaryBudget: MAX_MODEL_BINARY_BYTES });
    const parts: ModelUserPart[] = [];
    if (t.content.trim()) parts.push({ type: "text", text: t.content });
    let b = 0;
    for (const part of plan.parts) {
      if (part.type === "text") { parts.push(part); continue; }
      const att = atts.find((a) => a.id === plan.binaryIds[b]);
      b++;
      if (!att) continue;
      try {
        const bytes = await opts.download(att);
        parts.push(part.type === "image" ? { ...part, image: bytes } : { ...part, data: bytes });
        sentBinaryIds.push(att.id);
      } catch {
        parts.push({ type: "text", text: `[${att.name} could not be loaded from storage. Ask the artist to attach it again.]` });
      }
    }
    if (parts.length) messages.push({ role: "user", content: parts });
  }
  return { messages, sentBinaryIds, attachmentIds };
}
