import { useState } from "react";
import { devSignIn, SIGN_IN_URL } from "../session";

const REASONS: Record<string, string> = {
  missing_token: "Open Agent Studio from your Artispreneur account to sign in.",
  expired: "Your session ended. Sign in again from your Artispreneur account.",
  plan_not_eligible: "Agent Studio is included with All-Access and Pro.",
  studio_not_configured: "Agent Studio isn't switched on for this server yet.",
};

export function SignIn({ reason, onSignedIn }: { reason: string | null; onSignedIn: () => void }) {
  const [busy, setBusy] = useState(false);
  const [devError, setDevError] = useState<string | null>(null);
  const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);

  return (
    <div className="center-screen signin">
      <span className="brand-mark brand-mark-lg">A</span>
      <h1>Agent Studio</h1>
      <p className="lead">Your Artispreneur team of AI agents. Each one has its own memory and its own computer, and keeps working on your projects between visits.</p>
      <p className="muted">{REASONS[reason ?? "missing_token"] ?? "Sign in from your Artispreneur account to continue."}</p>
      {reason !== "studio_not_configured" && (
        <a className="btn btn-primary" href={SIGN_IN_URL}>
          Sign in with Artispreneur
        </a>
      )}
      {isLocal && (
        <div className="dev-box">
          <p className="small muted">Local development</p>
          <button
            className="btn"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setDevError(null);
              if (await devSignIn()) onSignedIn();
              else setDevError("Local sign-in is off. Set STUDIO_DEV_MODE=true and STUDIO_SESSION_SECRET in .dev.vars.");
              setBusy(false);
            }}
          >
            Use a local test session
          </button>
          {devError && <p className="small error-text">{devError}</p>}
        </div>
      )}
    </div>
  );
}
