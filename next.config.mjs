/**
 * next.config.mjs — Artispreneur Next.js 14 configuration.
 *
 * Sentry integration: wraps the config with @sentry/nextjs for source map
 * upload and auto-instrumentation. Gracefully falls back when Sentry is not
 * configured (no SENTRY_DSN), so the build never breaks on missing env vars.
 */

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dev-only preview pages (/dev-preview) set DEV_PREVIEW_NOSTRICT=1 to disable
  // strict-mode double effects so proactive UI states can be screenshotted.
  reactStrictMode: process.env.DEV_PREVIEW_NOSTRICT === "1" ? false : true,
  experimental: {
    // Enables instrumentation.ts register() at server boot (Next 14).
    // Used for central env validation (lib/env.ts) and tracing.
    instrumentationHook: true,
    // The royalties portal runner connects to a remote browser over CDP
    // (lib/royalties/runner/drivers/playwright-cdp.ts); keep playwright-core out of the bundle.
    serverComponentsExternalPackages: ["playwright-core", "@sparticuz/chromium", "ffmpeg-static"],
    // Paid downloads zip these repo folders at request time (lib/downloads/package.ts).
    outputFileTracingIncludes: {
      "/api/epk/packages/[id]/pdf": ["./node_modules/@sparticuz/chromium/bin/**/*"],
      "/api/artie/epk": ["./node_modules/@sparticuz/chromium/bin/**/*"],
      // Catana deep scan decodes MP3/M4A/FLAC/video with the bundled ffmpeg binary.
      "/api/catalog/[id]/deep-scan": ["./node_modules/ffmpeg-static/ffmpeg"],
      "/api/downloads/[sku]": ["./cloudflare/agents/**/*", "./agents/skills/**/*"],
    },
  },
  // Old department pages that are the same deliverable as a shop skill
  // (mirrors MARKETING_SLUG_MAP in lib/products.ts).
  async redirects() {
    const map = {
      "epk-builder": "create-an-epk",
      "release-engine": "release-music-with-dsp",
      "bio-writer": "create-an-artist-bio",
      "business-plan": "write-a-business-plan",
      "royalty-registration": "register-with-pro",
    };
    const services = Object.entries(map).map(([from, to]) => ({
      source: `/services/${from}`,
      destination: `/services/${to}`,
      permanent: true,
    }));
    // Console: 12+ menu items became 5 doors. Old routes forward (temporary, so
    // they are easy to reverse); /app/epk, /app/catalog and /app/projects still work directly.
    const console = [
      { source: "/app/overview", destination: "/app/home" },
      { source: "/app/agent-services", destination: "/app/shop" },
      { source: "/app/profile", destination: "/app/workspace?tab=record" },
      // IA v3 (2026-10-06): Record + Library became The Artist Vault;
      // Marketplace became The Artist Shop. Old links keep working.
      { source: "/app/record", destination: "/app/files" },
      // IA v5 (2026-12-02): Contracts left the Vault and became their own
      // section; what is left of the Vault is just Files. Old links keep working.
      { source: "/app/vault/contracts/:path*", destination: "/app/contracts/:path*" },
      { source: "/app/vault/identity", destination: "/app/contracts/identity" },
      { source: "/app/vault", destination: "/app/files" },
      { source: "/app/directory", destination: "/app/shop/directory" },
      { source: "/app/directory/:path*", destination: "/app/shop/directory/:path*" },
      { source: "/app/marketplace", destination: "/app/shop" },
      { source: "/app/marketplace/:path*", destination: "/app/shop/:path*" },
    ].map((r) => ({ ...r, permanent: false }));
    // Retired sample/demo pages. Real artist pages live at /artists/<slug>;
    // the EPK templates were sample content, so those URLs send people to the real EPK Builder.
    const epk = [
      { source: "/epk/profile", destination: "/artists", permanent: false },
      { source: "/epk/:template(general|booking|partnerships)", destination: "/services/create-an-epk", permanent: false },
    ];
    // WS13 campaign short links (CAMPAIGN-TEST-PACKAGE-2026-10-23, Part 5.2):
    // /royalty-health-check is the C1 short link for /recover (/royalty-check
    // itself is the app flow and stays); /contracts is the C2 short link for
    // /split-sheets; /news permanently lands on the WS8 news section at /daily.
    const campaign = [
      { source: "/royalty-health-check", destination: "/recover", permanent: true },
      { source: "/contracts", destination: "/split-sheets", permanent: true },
      { source: "/news", destination: "/daily", permanent: true },
    ];
    // Pure forwarding pages. Their page.tsx calls redirect(), but inside a
    // streamed layout that answers 307 with no Location header, so crawlers,
    // curl and no-JS clients never reach the target. Redirect at the edge too.
    const forwards = [
      { source: "/tools", destination: "/services", permanent: false },
      { source: "/connect", destination: "/connect/dashboard", permanent: false },
      { source: "/economy", destination: "/marketplace", permanent: false },
      { source: "/investirs", destination: "/investors", permanent: true },
    ];
    return [...services, ...console, ...epk, ...campaign, ...forwards];
  },
  webpack: (config, { isServer, webpack }) => {
    if (isServer) {
      // The PDF routes invoke Playwright in Node. Do not bundle its optional
      // browser transports into the server chunk.
      config.externals.push({ "playwright-core": "commonjs playwright-core", "@sparticuz/chromium": "commonjs @sparticuz/chromium" });
    }
    if (!isServer) {
      // pptxgenjs (browser .pptx export) imports "node:fs"/"node:https" in code
      // paths the browser never runs; strip the scheme so its `browser: false`
      // mappings apply instead of failing the client build.
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:/, (resource) => {
          resource.request = resource.request.replace(/^node:/, "");
        }),
      );
      config.resolve.fallback = { ...config.resolve.fallback, fs: false, https: false };
    }
    return config;
  },
};

// Sentry build plugin — only wraps when the SDK is installed and DSN is set.
// Dynamic import so the build works even if @sentry/nextjs is unresolvable.
let exportedConfig = nextConfig;

try {
  const { withSentryConfig } = await import("@sentry/nextjs");
  exportedConfig = withSentryConfig(nextConfig, {
    // Suppress noisy build logs unless auth token is set
    silent: !process.env.SENTRY_AUTH_TOKEN,
    // Hide source maps from client bundles (security)
    hideSourceMaps: true,
    // Auto-instrument API routes and server components
    autoInstrumentServerFunctions: true,
    // Disable build plugins when DSN is not configured
    disableServerWebpackPlugin: !process.env.SENTRY_DSN,
    disableClientWebpackPlugin: !process.env.NEXT_PUBLIC_SENTRY_DSN,
  });
} catch {
  // @sentry/nextjs not installed or not resolvable — continue without it.
}

export default exportedConfig;
