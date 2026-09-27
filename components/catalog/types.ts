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
  metadata?: {
    artist?: string;
    album?: string;
    year?: string;
    sample_rate?: number;
    bit_depth?: number;
    channels?: number;
    storage_bucket?: string;
    storage_path?: string;
    mime_type?: string;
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
  tier: "free" | "all_access" | "label";
  usedBytes: number;
  limitBytes: number;
  remainingBytes: number;
  percentUsed: number;
  formattedUsed: string;
  formattedLimit: string;
  formattedRemaining: string;
  isOverLimit: boolean;
}
