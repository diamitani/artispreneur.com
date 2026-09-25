/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Enables instrumentation.ts register() at server boot (Next 14).
    // Used for central env validation (lib/env.ts) and tracing.
    instrumentationHook: true,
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
    return Object.entries(map).map(([from, to]) => ({
      source: `/services/${from}`,
      destination: `/services/${to}`,
      permanent: true,
    }));
  },
  webpack: (config, { isServer, webpack }) => {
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

export default nextConfig;
