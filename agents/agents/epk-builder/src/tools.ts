import type { ToolContext } from './types.js';
const forbiddenHosts = ['localhost','127.0.0.1','169.254.169.254','metadata.google.internal'];
export function assertSafeOutboundUrl(raw: string, ctx: ToolContext) {
  const url = new URL(raw);
  if (!['https:','http:'].includes(url.protocol) || forbiddenHosts.includes(url.hostname) || url.hostname.endsWith('.local')) throw new Error('Blocked outbound URL.');
  if (ctx.sourceAllowlist.length && !ctx.sourceAllowlist.some(h => url.hostname === h || url.hostname.endsWith(`.${h}`))) throw new Error('URL host not approved for this job.');
  return url;
}
export async function fetchSubmittedLink(raw: string, ctx: ToolContext) {
  const url = assertSafeOutboundUrl(raw, ctx);
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'ArtispreneurEPKBot/0.1 (+contact@artispreneur.com)' } });
  if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html') && !contentType.includes('application/pdf')) throw new Error('Unsupported source content type.');
  const body = await response.arrayBuffer(); if (body.byteLength > 5_000_000) throw new Error('Source exceeds 5MB limit.');
  return { finalUrl: response.url, contentType, body, retrievedAt: new Date().toISOString() };
}
