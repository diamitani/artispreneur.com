/**
 * Catalogue upload flow: shared, dependency-free pieces.
 *
 * Audio masters go browser -> Supabase Storage directly (a signed upload URL),
 * because Vercel rejects request bodies above ~4.5 MB. The server only signs
 * the upload (/api/catalog/upload/sign) and then registers it
 * (/api/catalog/upload/complete). Safe to import from client and server.
 */
import { z } from "zod";

export const VALID_AUDIO_EXTENSIONS = ["mp3", "wav", "flac", "aiff", "aif", "m4a", "ogg", "aac", "opus"];

/** Music videos and performance clips: the deep scan reads their soundtrack and video facts. */
export const VALID_VIDEO_EXTENSIONS = ["mp4", "mov", "m4v", "webm"];

export function isVideoFileName(fileName: string): boolean {
  return VALID_VIDEO_EXTENSIONS.includes(extensionOf(fileName));
}

/** Matches the 150 MB limit on the catalog-audio bucket. */
export const MAX_AUDIO_UPLOAD_BYTES = 150 * 1024 * 1024;

/** How much of the file the server reads to parse tags and headers. */
export const AUDIO_HEAD_BYTES = 2 * 1024 * 1024;

export const UploadStatusSchema = z.enum(["draft", "unreleased", "released"]);

export const SignUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  fileSize: z.number().int().positive().max(MAX_AUDIO_UPLOAD_BYTES, "File is larger than the 150 MB upload limit."),
  mimeType: z.string().max(100).optional(),
});

export const CompleteUploadSchema = z.object({
  path: z.string().min(1).max(600),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().max(100).optional(),
  title: z.string().trim().max(200).optional(),
  artist: z.string().trim().max(200).optional(),
  isrc: z.string().trim().max(32).optional(),
  status: UploadStatusSchema.default("draft"),
});

export function extensionOf(fileName: string): string {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

export function isSupportedAudioFile(fileName: string, mimeType: string | undefined, allowedMimes: string[]): boolean {
  const ext = extensionOf(fileName);
  return VALID_AUDIO_EXTENSIONS.includes(ext) || VALID_VIDEO_EXTENSIONS.includes(ext) || (!!mimeType && allowedMimes.includes(mimeType));
}

/** A storage path is only acceptable if it lives inside the caller's own folder. */
export function isOwnedStoragePath(userId: string, path: string): boolean {
  if (!userId || !path) return false;
  if (path.includes("..") || path.includes("//") || path.includes("\\") || path.startsWith("/")) return false;
  return path.startsWith(`${userId}/`) && path.length > userId.length + 1;
}

export function safeUploadFileName(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100) || "audio-track"
  );
}
