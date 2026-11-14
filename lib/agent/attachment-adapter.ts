/**
 * assistant-ui AttachmentAdapter for chat uploads (Agent Standard §3.1).
 *
 * add():  sign (/api/chat/attachments) → PUT straight to Supabase Storage
 *         (progress) → verify + extract (/api/chat/attachments/[id]).
 * send(): returns the attachment with one file part whose data is
 *         `ap-attachment:<id>`; the chat adapter sends only that id, and the
 *         server loads the file for the signed-in user.
 */
import type { AttachmentAdapter, CompleteAttachment, PendingAttachment } from "@assistant-ui/react";
import { ATTACHMENT_ACCEPT, classifyUpload } from "@/lib/chat/attachments";
import { putToSignedUrl } from "@/lib/catana/client-upload";

export const ATTACHMENT_REF_PREFIX = "ap-attachment:";

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return typeof data?.error === "string" ? data.error : fallback;
  } catch {
    return fallback;
  }
}

export function createAttachmentAdapter(opts: { conversationId?: () => string | null | undefined } = {}): AttachmentAdapter {
  /** local attachment id → server attachment id (or the upload error). */
  const uploads = new Map<string, { serverId?: string; error?: string }>();

  return {
    accept: ATTACHMENT_ACCEPT,

    async *add({ file }): AsyncGenerator<PendingAttachment, void> {
      const localId = `local-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
      const type = classifyUpload(file.name, file.type);
      const base = {
        id: localId,
        type: type?.kind === "image" ? "image" : "document",
        name: file.name,
        contentType: type?.mediaType ?? file.type,
        file,
      } as const;
      const fail = (message: string): PendingAttachment => {
        uploads.set(localId, { error: message });
        return { ...base, status: { type: "incomplete", reason: "error", message } };
      };
      if (!type) {
        yield fail("This file type can't be attached. Use an image, PDF, Word (.docx), CSV or text file.");
        return;
      }
      yield { ...base, status: { type: "running", reason: "uploading", progress: 0 } };
      try {
        const conversationId = opts.conversationId?.() ?? undefined;
        const signRes = await fetch("/api/chat/attachments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, fileSize: file.size, mimeType: file.type || undefined, ...(conversationId ? { conversationId } : {}) }),
        });
        if (!signRes.ok) {
          yield fail(await readError(signRes, "Could not start the upload."));
          return;
        }
        const { id, signedUrl } = (await signRes.json()) as { id: string; signedUrl: string };
        await putToSignedUrl(signedUrl, file);
        // Uploaded; the server now checks the bytes and extracts any text.
        yield { ...base, status: { type: "running", reason: "uploading", progress: 90 } };
        const doneRes = await fetch(`/api/chat/attachments/${id}`, { method: "POST" });
        if (!doneRes.ok) {
          yield fail(await readError(doneRes, "The file uploaded but couldn't be read."));
          return;
        }
        uploads.set(localId, { serverId: id });
        yield { ...base, status: { type: "requires-action", reason: "composer-send" } };
      } catch (err) {
        yield fail(err instanceof Error ? err.message : "Upload failed.");
      }
    },

    async remove(attachment) {
      const entry = uploads.get(attachment.id);
      uploads.delete(attachment.id);
      if (entry?.serverId) {
        await fetch(`/api/chat/attachments/${entry.serverId}`, { method: "DELETE" }).catch(() => {});
      }
    },

    async send(attachment): Promise<CompleteAttachment> {
      const entry = uploads.get(attachment.id);
      if (!entry?.serverId) {
        throw new Error(entry?.error ?? `${attachment.name} is still uploading. Wait a moment, or remove it, then send.`);
      }
      return {
        ...attachment,
        status: { type: "complete" },
        content: [{
          type: "file",
          data: `${ATTACHMENT_REF_PREFIX}${entry.serverId}`,
          mimeType: attachment.contentType ?? "application/octet-stream",
          filename: attachment.name,
        }],
      };
    },
  };
}

/** Server attachment ids carried by a thread message (attachments or lifted file parts). */
export function attachmentIdsOf(message: {
  attachments?: readonly { content?: readonly { type: string; data?: unknown }[] }[];
  content?: readonly { type: string; data?: unknown }[];
}): string[] {
  const parts = [
    ...(message.attachments ?? []).flatMap((a) => a.content ?? []),
    ...(message.content ?? []),
  ];
  const ids = parts
    .filter((p) => p.type === "file" && typeof p.data === "string" && p.data.startsWith(ATTACHMENT_REF_PREFIX))
    .map((p) => (p.data as string).slice(ATTACHMENT_REF_PREFIX.length));
  return Array.from(new Set(ids));
}
