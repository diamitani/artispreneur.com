/**
 * Browser-side catalogue upload: sign -> send file straight to storage -> register.
 * Audio masters never pass through our server (Vercel caps request bodies at ~4.5 MB).
 */

export interface CatalogUploadFields {
  title?: string;
  artist?: string;
  isrc?: string;
  status: "draft" | "unreleased" | "released";
}

export interface CatalogUploadResult<TTrack = Record<string, unknown>, TStorage = Record<string, unknown>> {
  track: TTrack;
  storage: TStorage;
}

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return data?.error || data?.message || fallback;
  } catch {
    return fallback;
  }
}

/** PUTs the file to a signed storage URL, reporting progress (0-100). */
export function putToSignedUrl(signedUrl: string, file: File, onProgress?: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("cacheControl", "3600");
    form.append("", file); // storage expects the file under an empty field name

    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = "Upload to storage failed.";
      try {
        const body = JSON.parse(xhr.responseText);
        message = body?.message || body?.error || message;
      } catch {
        /* keep default */
      }
      if (xhr.status === 413) {
        message = "This file is larger than the storage limit set for your project.";
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("Network error while uploading. Check your connection and try again."));
    xhr.send(form);
  });
}

export async function uploadCatalogAudio<TTrack = Record<string, unknown>, TStorage = Record<string, unknown>>(
  file: File,
  fields: CatalogUploadFields,
  hooks: { onProgress?: (pct: number) => void; onUploaded?: () => void } = {}
): Promise<CatalogUploadResult<TTrack, TStorage>> {
  // 1. Ask the server for permission + a signed upload URL.
  const signRes = await fetch("/api/catalog/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: file.name, fileSize: file.size, mimeType: file.type || undefined }),
  });
  if (!signRes.ok) throw new Error(await readError(signRes, "Could not start the upload."));
  const { path, signedUrl } = (await signRes.json()) as { path: string; signedUrl: string };

  // 2. Send the file straight to storage.
  await putToSignedUrl(signedUrl, file, hooks.onProgress);
  hooks.onUploaded?.();

  // 3. Register it: the server reads the header, runs the AI evaluation, saves the track.
  const completeRes = await fetch("/api/catalog/upload/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      path,
      fileName: file.name,
      mimeType: file.type || undefined,
      title: fields.title || undefined,
      artist: fields.artist || undefined,
      isrc: fields.isrc || undefined,
      status: fields.status,
    }),
  });
  if (!completeRes.ok) throw new Error(await readError(completeRes, "Upload finished but saving the track failed."));
  const data = await completeRes.json();
  return { track: data.track, storage: data.storage };
}
