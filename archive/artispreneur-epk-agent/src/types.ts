export type EpkStatus = 'draft' | 'enriching' | 'rendering' | 'needs_review' | 'ready_for_approval' | 'approved' | 'deployed' | 'failed';
export type Visibility = 'private' | 'public';
export interface Provenance { sourceType: 'artist_submission' | 'provider_api' | 'submitted_url' | 'file'; sourceUrl?: string; retrievedAt: string; connector?: string; confidence: number; }
export interface Artifact { type: string; uri: string; checksum: string; visibility: Visibility; version: number; provenance: Provenance[]; }
export interface EpkJob { id: string; tenantId: string; artistId: string; status: EpkStatus; purpose: string; template: string; input: unknown; artifacts: Artifact[]; }
export interface ToolContext { jobId: string; tenantId: string; sourceAllowlist: string[]; consent: Record<string, unknown>; correlationId: string; }
