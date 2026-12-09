export interface SocialMetrics { followers?: number; posts?: number; likes?: number; comments?: number; shares?: number; views?: number; platform: string; retrievedAt: string; }
export interface EngagementResult { platform: string; score: number | null; formula: string; caveats: string[]; }
export function calculateEngagementScore(m: SocialMetrics): EngagementResult {
  const interactions = (m.likes ?? 0) + (m.comments ?? 0) + (m.shares ?? 0);
  if (!m.followers || m.followers <= 0) return { platform: m.platform, score: null, formula: 'unavailable: followers missing or zero', caveats: ['Do not infer a rate without a follower denominator.'] };
  const rate = interactions / m.followers;
  const score = Math.round(Math.min(100, Math.log1p(rate * 100) / Math.log(11) * 100) * 10) / 10;
  return { platform: m.platform, score, formula: 'min(100, ln(1 + 100 × ((likes + comments + shares) / followers)) / ln(11) × 100)', caveats: ['Metrics vary by platform and retrieval window; compare only as directional signals.', `Retrieved ${m.retrievedAt}.`] };
}
