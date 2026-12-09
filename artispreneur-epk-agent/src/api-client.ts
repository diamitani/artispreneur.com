export class ArtispreneurApiClient {
  constructor(private baseUrl = process.env.ARTISPRENEUR_API_BASE_URL!, private apiKey = process.env.ARTISPRENEUR_INTERNAL_API_KEY!) {}
  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, { ...init, headers: { 'content-type': 'application/json', 'x-api-key': this.apiKey, ...(init.headers ?? {}) } });
    if (!response.ok) throw new Error(`Artispreneur API ${response.status}: ${await response.text()}`);
    return response.json() as Promise<T>;
  }
  createJob(payload: unknown) { return this.request('/v1/epk/jobs', { method: 'POST', body: JSON.stringify(payload) }); }
  getJob(jobId: string) { return this.request(`/v1/epk/jobs/${encodeURIComponent(jobId)}`); }
  runJob(jobId: string) { return this.request(`/v1/epk/jobs/${encodeURIComponent(jobId)}/run`, { method: 'POST' }); }
  approve(jobId: string, action: 'publish_preview' | 'deploy_production', artifactChecksum: string) { return this.request(`/v1/epk/jobs/${encodeURIComponent(jobId)}/approvals`, { method: 'POST', body: JSON.stringify({ action, artifact_checksum: artifactChecksum }) }); }
}
