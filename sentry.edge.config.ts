import * as Sentry from "@sentry/nextjs";

/**
 * Sentry Edge runtime configuration (Vercel Edge Functions / middleware).
 * Lightweight — just error capture, no replays or heavy integrations.
 */
Sentry.init({
  dsn: process.env.SENTRY_DSN || "",
  enabled: !!process.env.SENTRY_DSN,
  tracesSampleRate: 0.1,
  sampleRate: 1.0,
  environment: process.env.VERCEL_ENV || "development",
});
