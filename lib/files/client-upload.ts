/**
 * Browser-side library upload, the same three steps as a chat attachment:
 * sign (/api/chat/attachments) → PUT straight to storage → verify, extract
 * text and OCR (/api/chat/attachments/[id]). The file then shows on the Files
 * page and can be attached in chat or read by the agents.
 */
import { classifyUpload } from "@/lib/chat/attachments";
import { putToSignedUrl } from "@/lib/catana/client-upload";

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return typeof data?.error === "string" ? data.error : fallback;
  } catch {
    return fallback;
  }
}

export interface LibraryUploadResult {
  id: string;
  readAs: "text" | "vision" | "none";
  ocr: boolean;
}

export async function uploadToLibrary(file: File, onProgress?: (pct: number) => void): Promise<LibraryUploadResult> {
  if (!classifyUpload(file.name, file.type)) {
    throw new Error(`${file.name}: this file type can't be uploaded here. Use an image (PNG, JPG, WebP, GIF), PDF, Word (.docx), CSV or text file. Audio goes to the Catalogue.`);
  }
  const signRes = await fetch("/api/chat/attachments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: file.name, fileSize: file.size, mimeType: file.type || undefined }),
  });
  if (!signRes.ok) throw new Error(await readError(signRes, `${file.name}: could not start the upload.`));
  const { id, signedUrl } = (await signRes.json()) as { id: string; signedUrl: string };
  await putToSignedUrl(signedUrl, file, (pct) => onProgress?.(Math.min(90, Math.round(pct * 0.9))));
  const doneRes = await fetch(`/api/chat/attachments/${id}`, { method: "POST" });
  if (!doneRes.ok) throw new Error(await readError(doneRes, `${file.name} uploaded but couldn't be read.`));
  const done = (await doneRes.json()) as { readAs?: LibraryUploadResult["readAs"]; ocr?: boolean };
  onProgress?.(100);
  return { id, readAs: done.readAs ?? "none", ocr: Boolean(done.ocr) };
}
