/**
 * Read the text out of a document the artist attaches (PDF, Word, text, or a
 * photo/scan). Text layers are read directly; images and scanned PDFs go
 * through the same vision OCR the chat uploads use. The file is read in memory
 * and not stored here.
 */
import { sharedPrivateHoldOn } from "@/lib/ai/private-hold";
import { classifyUpload, sniffMatches, MAX_EXTRACTED_CHARS } from "@/lib/chat/attachments";
import { extractAttachmentText } from "@/lib/chat/extract";
import { ocrAttachment, ocrEnabled, isOcrText, OCR_HEADER } from "@/lib/chat/ocr";

export const DOCUMENT_MAX_BYTES = 15 * 1024 * 1024;

export interface DocumentText {
  text: string;
  source: "pdf" | "docx" | "text" | "ocr";
  pages: number | null;
  name: string;
}

export class DocumentError extends Error {
  constructor(message: string, readonly status: 415 | 422) {
    super(message);
  }
}

export async function readDocumentText(file: { name: string; type: string; size: number; arrayBuffer(): Promise<ArrayBuffer> }): Promise<DocumentText> {
  if (file.size === 0 || file.size > DOCUMENT_MAX_BYTES) throw new DocumentError("Files must be under 15 MB.", 422);
  const cls = classifyUpload(file.name, file.type);
  if (!cls) throw new DocumentError("Use a PDF, Word (.docx), text file, or a photo (PNG, JPG).", 415);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!sniffMatches(cls.kind, cls.mediaType, bytes)) throw new DocumentError("That file doesn't look like what its name says. Try saving it again.", 415);

  const ex = await extractAttachmentText(cls.kind, bytes).catch(() => null);
  if (!ex) throw new DocumentError("Couldn't read that file. Try a different export, or paste the text.", 422);

  if (ex.text && ex.ocrStatus === "text") {
    const source = cls.kind === "pdf" ? "pdf" : cls.kind === "docx" ? "docx" : "text";
    return { text: ex.text.slice(0, MAX_EXTRACTED_CHARS), source, pages: ex.pages, name: file.name };
  }
  // Photo or scanned PDF: read it with the vision model.
  if ((cls.kind === "image" || cls.kind === "pdf") && !sharedPrivateHoldOn() && ocrEnabled()) {
    const ocr = await ocrAttachment({ kind: cls.kind, mediaType: cls.mediaType, bytes, fileName: file.name });
    if (ocr && isOcrText(ocr)) return { text: ocr.slice(OCR_HEADER.length).trim(), source: "ocr", pages: ex.pages, name: file.name };
  }
  throw new DocumentError("No readable text found in that file. If it's a scan or photo, make sure the text is sharp, or paste it instead.", 422);
}
