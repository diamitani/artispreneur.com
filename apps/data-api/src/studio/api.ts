/** Small JSON API for the Studio app (catalog, who am I, local dev sign-in). */
import { Hono } from "hono";
import { agentCard, STUDIO_AGENTS } from "./catalog";
import { claimsFrom } from "./gate";
import { signStudioToken } from "./session";

export interface StudioApiConfig {
  secret?: string;
  devMode: boolean;
  modelReady: boolean;
  shell: boolean;
  data: boolean;
  model: string;
}

export const DEV_USER = "dev-user-0001";

export function createStudioApi(config: StudioApiConfig) {
  const api = new Hono();
  api.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });

  api.get("/catalog", (c) =>
    c.json({
      agents: STUDIO_AGENTS.map(agentCard),
      teams: [
        { id: "artist", name: "Artist Team", lead: "artist-success-orchestrator", description: "Your career team: booking, PR, releases, brand, money, legal setup." },
        { id: "label", name: "Label Team", lead: "label-manager", description: "The jobs a record label does, from A&R to royalties. For artists running their own label." },
      ],
    }),
  );

  api.get("/me", async (c) => {
    const claims = await claimsFrom(c.req.raw, config.secret);
    if (claims instanceof Response) return claims;
    return c.json({
      user: { id: claims.sub, name: claims.name ?? null, tier: claims.tier, expiresAt: new Date(claims.exp * 1000).toISOString() },
      server: { modelReady: config.modelReady, model: config.model, shell: config.shell, data: config.data },
    });
  });

  // Local development only: wrangler dev with STUDIO_DEV_MODE=true. In any
  // deployed Worker this route is a 404 (sign-in comes from artispreneur.com).
  api.post("/dev-session", async (c) => {
    if (!config.devMode || !config.secret) return c.json({ error: "not_found" }, 404);
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = await signStudioToken({ sub: DEV_USER, tier: "pro", exp, name: "Local test artist" }, config.secret);
    return c.json({ token });
  });

  return api;
}
