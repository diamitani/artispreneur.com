/** Mirrors src/studio/studio-agent.ts StudioState (kept in sync by hand; small). */
export interface Check {
  criterion: string;
  state: "passed" | "failed" | "not_run";
  rejectionReason?: string;
}
export interface ReviewItem {
  id: string;
  path: string;
  title: string;
  summary: string;
  agent: string;
  status: "pending" | "approved" | "changes_requested";
  checks: Check[];
  receipt: { complete: boolean };
  note: string | null;
  createdAt: string;
  decidedAt: string | null;
}
export interface InboxItem {
  id: string;
  from: string;
  fromName: string;
  brief: string;
  path: string;
  createdAt: string;
  status: "new" | "started" | "dismissed";
}
export interface StudioState {
  reviews: ReviewItem[];
  inbox: InboxItem[];
  capabilities: { files: true; shell: boolean; data: boolean; handoffs: true } | null;
  initialized: boolean;
}
export type Call = (method: string, args?: unknown[]) => Promise<unknown>;
