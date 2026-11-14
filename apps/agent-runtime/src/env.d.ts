// Optional secret, not in wrangler.jsonc → secrets.required (so `wrangler types` omits it).
// Only for an authenticated Cloudflare AI Gateway (sent as cf-aig-authorization).
declare namespace Cloudflare {
  interface Env {
    CF_AIG_TOKEN?: string;
  }
}
interface Env {
  CF_AIG_TOKEN?: string;
}
