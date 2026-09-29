import * as Sentry from "@sentry/nextjs";

/**
 * Sentry server-side configuration.
 *
 * Initializes error tracking and performance monitoring for the Node.js runtime.
 * Only active when SENTRY_DSN is set — the app degrades silently without it.
 *
 * Configures:
 * - 100% error capture (critical for early-stage — we need to see everything)
 * - 20% transaction sampling (balance cost vs. observability)
 * - Source maps uploaded via @sentry/nextjs build plugin
 */
Sentry.init({
  dsn: process.env.SENTRY_DSN || "",
  enabled: !!process.env.SENTRY_DSN,

  // Performance: sample 20% of transactions in production, 100% in dev
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.2 : 1.0,

  // Capture 100% of errors — at seed stage, every error matters
  sampleRate: 1.0,

  environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
  release: process.env.VERCEL_GIT_COMMIT_SHA || "local",

  // Filter noise
  ignoreErrors: [
    // Next.js internal navigation (not real errors)
    "NEXT_NOT_FOUND",
    "NEXT_REDIRECT",
    // Browser extensions injecting errors
    /^chrome-extension:/,
    // Network timeouts on slow mobile
    "AbortError",
    "TimeoutError",
  ],

  beforeSend(event) {
    // Never send PII to Sentry — strip user emails from breadcrumbs
    if (event.breadcrumbs) {
      event.breadcrumbs = event.breadcrumbs.map((b) => {
        if (b.data?.email) {
          b.data.email = "[REDACTED]";
        }
        return b;
      });
    }
    return event;
  },
});
