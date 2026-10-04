import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import {
  createServerAuthClient,
  createServiceClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getUserStorageQuota } from "@/lib/catana/storage";
import DedicatedUploadClient from "./DedicatedUploadClient";

export const metadata: Metadata = {
  title: "Upload Master Audio | Artispreneur Catalog",
  description: "Upload audio files to your private Supabase vault and extract metadata automatically.",
};

export default async function CatalogUploadPage() {
  let quota = null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = createServerAuthClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const sb = createServiceClient();
        quota = await getUserStorageQuota(sb, user.id);
      }
    } catch {
      // Safe fallback
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center gap-2">
        <Link
          href="/app/catalog"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-brand transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Catalogue</span>
        </Link>
      </div>

      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Master Audio Vault & Metadata Extractor
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Upload your WAV, MP3, or FLAC masters. Artispreneur uploads directly to your Supabase audio storage and extracts DDEX metadata, BPM, Key, and rights readiness.
        </p>
      </div>

      <DedicatedUploadClient storageQuota={quota} />
    </div>
  );
}
