export interface CatalogTrack {
  id: string;
  user_id: string;
  title: string;
  isrc: string | null;
  status: "draft" | "unreleased" | "released";
  duration_seconds: number | null;
  bpm: number | null;
  musical_key: string | null;
  primary_genre: string | null;
  sub_genres?: string[] | null;
  audio_file_url: string | null;
  audio_file_size: number | null;
  audio_format: string | null;
  completeness_score: number | null;
  sync_ready: boolean | null;
  copyright_alert: boolean | null;
  cover_art_url?: string | null;
  dsp_links?: Record<string, string> | null;
  lyrics?: string | null;
  /** Measured features; `deep_scan` holds the latest Catana deep scan (lib/catana/deep-scan.ts). */
  audio_features?: Record<string, unknown> | null;
  metadata?: {
    artist?: string;
    album?: string;
    year?: string;
    features?: string[] | string;
    producers?: string[] | string;
    writers?: string[] | string;
    credits?: string;
    release_date?: string;
    upc?: string;
    frequency?: number;
    style?: string;
    sample_rate?: number;
    bit_depth?: number;
    channels?: number;
    storage_bucket?: string;
    storage_path?: string;
    mime_type?: string;
    stream_count?: number;
    publishing_splits?: Array<{
      id?: string;
      contributor_name: string;
      legal_name?: string;
      email?: string;
      role: string;
      writer_share_percent: number;
      publisher_share_percent: number;
      total_composition_share_percent: number;
      pro_affiliation?: string;
      pro_cae_ipi?: string;
      publisher_name?: string;
      publisher_ipi?: string;
      status?: string;
    }>;
    master_splits?: Array<{
      id?: string;
      contributor_name: string;
      legal_name?: string;
      email?: string;
      role: string;
      ownership_percent: number;
      revenue_share_percent: number;
      label_or_master_owner?: string;
      recoupment_terms?: string;
      status?: string;
    }>;
    agreements?: Array<{
      id: string;
      agreement_type: string;
      title: string;
      parties: string[];
      effective_date?: string;
      status: string;
      file_url?: string;
      notes?: string;
    }>;
    splits?: Array<{
      name: string;
      role: string;
      publishing: number;
      master: number;
      proAffiliation?: string;
      signed?: boolean;
    }>;
    ai_evaluation?: {
      completeness_tier?: string;
      sync_suitability?: number;
      pro_opportunity_probability?: number;
      has_pro_opportunity?: boolean;
      recommendations?: string[];
      is_mock?: boolean;
    };
    [key: string]: unknown;
  } | null;
  created_at: string;
}

export interface StorageQuota {
  tier: "free" | "all_access" | "pro" | "label";
  usedBytes: number;
  limitBytes: number;
  remainingBytes: number;
  percentUsed: number;
  formattedUsed: string;
  formattedLimit: string;
  formattedRemaining: string;
  isOverLimit: boolean;
}
