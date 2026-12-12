"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { trackFunnel } from "@/lib/analytics/funnel";
import { safeNext } from "@/lib/auth/safe-next";

/**
 * Email + password sign-in form. Posts to /api/auth/password (server-side)
 * so no Supabase key ever ships to the browser. Toggles between sign-in
 * and account creation.
 */
type Mode = "signin" | "signup" | "magic";

const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

export function LoginForm({ defaultMode = "signin" }: { defaultMode?: Exclude<Mode, "magic"> } = {}) {
  const searchParams = useSearchParams();
  // Same-site paths only (query kept); anything else falls back.
  const next = safeNext(
    searchParams.get("next"),
    defaultMode === "signup" ? "/intake" : "/app/home",
  );
  const linkError = searchParams.get("error");
  // ?mode=signup (used by signup-intent links) opens on account creation.
  const [mode, setMode] = useState<Mode>(
    searchParams.get("mode") === "signup" ? "signup" : defaultMode,
  );
  const [magicSent, setMagicSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [googleEnabled, setGoogleEnabled] = useState(false);

  // Google sign-in only appears when this deployment has it configured -
  // no dead buttons. /api/auth/google answers honestly either way.
  useEffect(() => {
    fetch("/api/auth/google", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { enabled?: boolean }) => setGoogleEnabled(d.enabled === true))
      .catch(() => setGoogleEnabled(false));
  }, []);

  async function startGoogle() {
    trackFunnel("google_oauth_clicked", { mode });
    setState("working");
    setError("");
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ next }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) {
        setError(body.error ?? "Google sign-in is not available right now — use email and password below.");
        setState("error");
        return;
      }
      window.location.href = body.url;
    } catch {
      setError("Network error — check your connection and try again.");
      setState("error");
    }
  }

  const nextIsIntake = next === "/intake" || next.startsWith("/intake?");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("working");
    setError("");
    setNeedsConfirmation(false);
    try {
      trackFunnel(mode === "signup" ? "signup_submitted" : "signin_submitted", { method: "password" });
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password: mode === "magic" ? undefined : password, mode, next }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Couldn't sign you in — try again.");
        setState("error");
        return;
      }
      if (body.magicSent) {
        setMagicSent(true);
        setState("done");
        return;
      }
      if (body.needsConfirmation) {
        setNeedsConfirmation(true);
        setState("done");
        return;
      }
      trackFunnel(mode === "signup" ? "signup_succeeded" : "signin_succeeded", { method: "password" });
      window.location.href = next;
    } catch {
      setError("Network error — check your connection and try again.");
      setState("error");
    }
  }

  if (state === "done" && magicSent) {
    return (
      <div className="rounded-ap border border-line bg-card p-6 text-center shadow-ap">
        <p className="font-display text-xl">Check your inbox.</p>
        <p className="mt-2 text-sm text-ink-soft">
          We emailed a sign-in link to{" "}
          <span className="font-semibold text-ink">{email}</span>. Click it and you are in,
          no password needed. New here? The same link creates your free account.
        </p>
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setMagicSent(false);
            setState("idle");
          }}
          className="mt-4 font-semibold text-brand hover:underline"
        >
          Back to sign in →
        </button>
      </div>
    );
  }

  if (state === "done" && needsConfirmation) {
    return (
      <div className="rounded-ap border border-line bg-card p-6 text-center shadow-ap">
        <p className="font-display text-xl">Check your inbox.</p>
        <p className="mt-2 text-sm text-ink-soft">
          We sent a confirmation link to{" "}
          <span className="font-semibold text-ink">{email}</span>. Click it,
          then {nextIsIntake ? "return to save your roadmap." : "sign in with your new password."}
        </p>
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setState("idle");
          }}
          className="mt-4 font-semibold text-brand hover:underline"
        >
          Back to sign in →
        </button>
      </div>
    );
  }

  const switchMode = (m: Mode) => {
    setMode(m);
    setState("idle");
    setError("");
  };

  async function googleSignIn() {
    setError("");
    try {
      const { createBrowserClient } = await import("@supabase/ssr");
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !anon) throw new Error("Google sign-in is not configured.");
      const supabase = createBrowserClient(url, anon);
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthError) throw oauthError;
    } catch {
      setError("Google sign-in could not start. Use email below instead.");
      setState("error");
    }
  }

  return (
    <div>
      <div className="mb-6 grid grid-cols-3 gap-1 rounded-ap border border-line bg-elevated p-1">
        {(["signin", "signup", "magic"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            aria-pressed={mode === m}
            className={`rounded-ap px-3 py-2 text-sm font-semibold transition-colors ${
              mode === m
                ? "bg-card text-ink shadow-ap"
                : "text-ink-faint hover:text-ink"
            }`}
          >
            {m === "signin" ? "Sign in" : m === "signup" ? "Create account" : "Email me a link"}
          </button>
        ))}
      </div>

      {googleEnabled && (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => void startGoogle()}
            disabled={state === "working"}
            className="w-full rounded-ap border border-line bg-card px-4 py-3 text-sm font-semibold text-ink shadow-ap transition-colors hover:bg-elevated disabled:opacity-50"
          >
            Continue with Google
          </button>
          <p className="mt-3 flex items-center gap-3 text-xs text-ink-faint">
            <span className="h-px flex-1 bg-line" />
            or with email
            <span className="h-px flex-1 bg-line" />
          </p>
        </div>
      )}
      {GOOGLE_ENABLED && (
        <button
          type="button"
          onClick={() => void googleSignIn()}
          className="mb-4 w-full rounded-ap border border-line bg-card px-4 py-3 font-semibold text-ink shadow-ap transition-colors hover:border-ink"
        >
          Continue with Google
        </button>
      )}

      <form
        onSubmit={submit}
        className="rounded-ap border border-line bg-card p-6 shadow-ap"
      >
        <label
          htmlFor="login-email"
          className="mb-2 block text-sm font-semibold text-ink"
        >
          Email address
        </label>
        <input data-clarity-mask="true"
          id="login-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-ap border border-line bg-bg px-4 py-3 text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
        />

        {mode !== "magic" && (
          <>
            <label
              htmlFor="login-password"
              className="mb-2 mt-4 block text-sm font-semibold text-ink"
            >
              Password
            </label>
            <input data-clarity-mask="true"
              id="login-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                mode === "signin" ? "Your password" : "Choose a password (6+ characters)"
              }
              className="w-full rounded-ap border border-line bg-bg px-4 py-3 text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
          </>
        )}
        {mode === "magic" && (
          <p className="mt-4 text-sm text-ink-soft">
            No password. We email you a one-time link that signs you in, and creates
            your free account if you are new.
          </p>
        )}

        {state === "error" && error && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        {linkError && state === "idle" && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {linkError}
          </p>
        )}
        <button
          type="submit"
          disabled={state === "working"}
          className="mt-4 w-full rounded-ap bg-brand px-4 py-3 font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
        >
          {state === "working"
            ? mode === "magic"
              ? "Sending link…"
              : mode === "signin"
                ? "Signing in…"
                : "Creating account…"
            : mode === "magic"
              ? "Email me a sign-in link"
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
        </button>
        <p className="mt-3 text-xs text-ink-faint">
          Your roadmap is free to build. Create an account only to save it and
          continue in your workspace. Directory contacts and CSV are free when you sign in.
        </p>
      </form>
    </div>
  );
}
