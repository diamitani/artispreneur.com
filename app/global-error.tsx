"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * Next.js global error boundary — catches unhandled errors from any route.
 *
 * Reports to Sentry (when configured) and shows a clean recovery UI
 * instead of a white screen. This replaces the default Next.js error page
 * with branded error handling.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          background: "#0a0a0a",
          color: "#e5e5e5",
        }}
      >
        <div style={{ textAlign: "center", maxWidth: 480, padding: 32 }}>
          <div
            style={{
              fontSize: 48,
              marginBottom: 16,
              filter: "grayscale(0.3)",
            }}
          >
            🎵
          </div>
          <h1
            style={{
              fontSize: 24,
              fontWeight: 700,
              marginBottom: 8,
              color: "#fff",
            }}
          >
            Something went wrong
          </h1>
          <p
            style={{
              fontSize: 15,
              lineHeight: 1.6,
              color: "#a3a3a3",
              marginBottom: 24,
            }}
          >
            We hit an unexpected note. Our team has been notified and is looking
            into it. You can try again or head back to the homepage.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <button
              onClick={reset}
              style={{
                padding: "10px 20px",
                borderRadius: 8,
                border: "1px solid #333",
                background: "#1a1a1a",
                color: "#fff",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                padding: "10px 20px",
                borderRadius: 8,
                border: "none",
                background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                color: "#fff",
                fontSize: 14,
                fontWeight: 500,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              Go home
            </a>
          </div>
          {error.digest && (
            <p
              style={{
                fontSize: 11,
                color: "#525252",
                marginTop: 24,
                fontFamily: "monospace",
              }}
            >
              Error ID: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
