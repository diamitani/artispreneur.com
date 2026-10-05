export type JobStatus = 'draft' | 'queued' | 'running' | 'completed' | 'failed' | 'needs_approval';
export type Visibility = 'private' | 'public';

export interface Provenance {
  sourceType: 'artist_submission' | 'provider_api' | 'submitted_url' | 'file';
  sourceUrl?: string;
  retrievedAt: string;
  connector?: string;
  confidence: number;
}

export interface Artifact {
  type: string;
  uri: string;
  checksum: string;
  visibility: Visibility;
  version: number;
  provenance: Provenance[];
}

export interface NextAction {
  action: string;
  desk: string;
  deadlineDays: number;
}

export interface AgentJob {
  id: string;
  tenantId: string;
  artistId: string;
  status: JobStatus;
  intake: unknown;
  artifacts: Artifact[];
  nextAction?: NextAction;
}
