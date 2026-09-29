import * as Sentry from "@sentry/nextjs";

/**
 * Sentry client-side configuration.
 *
 * Captures browser errors, unhandled promise rejections, and console.error.
 * Replay sessions capture the last 30s before an error for debugging context.
 * Only active when NEXT_PUBLIC_SENTRY_DSN is set.
 */
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN || "",
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,

  tracesSampleRate: 0.1, // Light client-side tracing
  sampleRate: 1.0,

  environment: process.env.NEXT_PUBLIC_VERCEL_ENV || "development",

  // Replay: capture error sessions only (no privacy cost for normal browsing)
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,

  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],

  ignoreErrors: [
    "NEXT_NOT_FOUND",
    "NEXT_REDIRECT",
    /^chrome-extension:/,
    "ResizeObserver loop",
    "AbortError",
  ],
});
