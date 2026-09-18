/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Enables instrumentation.ts register() at server boot (Next 14).
    // Used for central env validation (lib/env.ts).
    instrumentationHook: true,
  },
};

export default nextConfig;
