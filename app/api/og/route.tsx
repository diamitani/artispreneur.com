import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

/**
 * GET /api/og — Dynamic Open Graph image generation.
 *
 * Query params:
 *   - title: Primary heading (required, max 100 chars)
 *   - subtitle: Secondary text (optional, max 200 chars)
 *   - type: Visual variant — "default" | "skill" | "course" | "artist" (default: "default")
 *
 * Returns a 1200x630 PNG OG image branded with Artispreneur identity.
 * Used by social previews on LinkedIn, Twitter/X, Facebook, Slack, Discord.
 *
 * Examples:
 *   /api/og?title=Get Your EIN&subtitle=Free AI-Powered Business Setup&type=skill
 *   /api/og?title=Artispreneur Academy&type=course
 */
export const runtime = "edge";

const GRADIENT_MAP: Record<string, { from: string; to: string; accent: string }> = {
  default: { from: "#0f0326", to: "#1a0a2e", accent: "#8b5cf6" },
  skill: { from: "#0a1628", to: "#0f2140", accent: "#3b82f6" },
  course: { from: "#0a2818", to: "#0f4028", accent: "#22c55e" },
  artist: { from: "#280a1a", to: "#400f28", accent: "#ec4899" },
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = (searchParams.get("title") || "Artispreneur").slice(0, 100);
  const subtitle = (searchParams.get("subtitle") || "The AI-powered operating system for independent artists").slice(0, 200);
  const type = searchParams.get("type") || "default";
  const colors = GRADIENT_MAP[type] || GRADIENT_MAP.default;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          padding: "80px",
          background: `linear-gradient(135deg, ${colors.from} 0%, ${colors.to} 50%, ${colors.from} 100%)`,
          fontFamily: '"Inter", "Helvetica Neue", Arial, sans-serif',
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Background decoration */}
        <div
          style={{
            position: "absolute",
            top: "-100px",
            right: "-100px",
            width: "500px",
            height: "500px",
            borderRadius: "50%",
            background: `radial-gradient(circle, ${colors.accent}15, transparent 70%)`,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "-150px",
            left: "200px",
            width: "600px",
            height: "600px",
            borderRadius: "50%",
            background: `radial-gradient(circle, ${colors.accent}10, transparent 70%)`,
            display: "flex",
          }}
        />

        {/* Logo mark */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "40px",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              background: `linear-gradient(135deg, ${colors.accent}, ${colors.accent}aa)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
            }}
          >
            🎵
          </div>
          <span
            style={{
              fontSize: "20px",
              fontWeight: 600,
              color: "#a3a3a3",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
            }}
          >
            Artispreneur
          </span>
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: title.length > 40 ? "48px" : "60px",
            fontWeight: 800,
            color: "#ffffff",
            lineHeight: 1.15,
            marginBottom: "20px",
            maxWidth: "900px",
            display: "flex",
          }}
        >
          {title}
        </div>

        {/* Subtitle */}
        <div
          style={{
            fontSize: "24px",
            fontWeight: 400,
            color: "#a3a3a3",
            lineHeight: 1.5,
            maxWidth: "700px",
            display: "flex",
          }}
        >
          {subtitle}
        </div>

        {/* Bottom accent line */}
        <div
          style={{
            position: "absolute",
            bottom: "0",
            left: "0",
            right: "0",
            height: "4px",
            background: `linear-gradient(90deg, transparent, ${colors.accent}, transparent)`,
            display: "flex",
          }}
        />

        {/* Domain watermark */}
        <div
          style={{
            position: "absolute",
            bottom: "32px",
            right: "80px",
            fontSize: "16px",
            fontWeight: 500,
            color: "#525252",
            display: "flex",
          }}
        >
          artispreneur.com
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
