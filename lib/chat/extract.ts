/**
 * Server-side text extraction for chat attachments (Agent Standard §3.2):
 * PDF text layer (unpdf), DOCX (mammoth), CSV/TXT (UTF-8). Images have no
 * text layer; they go to a vision model as image parts instead.
 */
import { MAX_EXTRACTED_CHARS, pdfOcrStatus, type AttachmentKind } from "./attachments";

export interface Extraction {
  text: string | null;
  pages: number | null;
  ocrStatus: "text" | "needs_vision" | "none";
}

function clip(text: string): string {
  return text.length > MAX_EXTRACTED_CHARS ? text.slice(0, MAX_EXTRACTED_CHARS) : text;
}

export async function extractAttachmentText(kind: AttachmentKind, bytes: Uint8Array): Promise<Extraction> {
  switch (kind) {
    case "image":
      return { text: null, pages: null, ocrStatus: "needs_vision" };
    case "csv":
    case "text":
      return { text: clip(new TextDecoder("utf-8").decode(bytes).replace(/^\uFEFF/, "")), pages: null, ocrStatus: "text" };
    case "docx": {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      const text = clip(value.replace(/\n{3,}/g, "\n\n").trim());
      return { text, pages: null, ocrStatus: text ? "text" : "none" };
    }
    case "pdf": {
      const { extractText, getDocumentProxy } = await import("unpdf");
      // pdf.js may detach the buffer it is given; hand it a copy.
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const { totalPages, text } = await extractText(pdf, { mergePages: true });
      const merged = clip(String(text ?? "").trim());
      const status = pdfOcrStatus(merged, totalPages);
      return { text: merged || null, pages: totalPages, ocrStatus: status };
    }
  }
}
