import { useCallback, useEffect, useState } from "react";
import { AgentRoom } from "./components/AgentRoom";
import { SignIn } from "./components/SignIn";
import { Team } from "./components/Team";
import { fetchCatalog, fetchMe, type Catalog, type Me } from "./session";

/** Tiny hash router: #/ is the team, #/agent/<slug> is an agent's room. */
function useRoute(): string {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash.replace(/^#/, "") || "/";
}

export function App() {
  const route = useRoute();
  const [me, setMe] = useState<Me | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchMe();
    if ("error" in result) {
      setMe(null);
      setAuthError(result.error);
    } else {
      setMe(result);
      setAuthError(null);
      setCatalog(await fetchCatalog());
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="center-screen" aria-busy="true">
        <div className="spinner" aria-hidden="true" />
        <p className="muted">Opening Agent Studio…</p>
      </div>
    );
  }
  if (!me || !catalog) return <SignIn reason={authError} onSignedIn={load} />;

  const slug = route.startsWith("/agent/") ? route.slice("/agent/".length) : null;
  const agent = slug ? catalog.agents.find((a) => a.slug === slug) : null;

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#/" aria-label="Agent Studio home">
          <span className="brand-mark">A</span>
          <span className="brand-text">
            <strong>Agent Studio</strong>
            <small>Artispreneur</small>
          </span>
        </a>
        <div className="topbar-right">
          {!me.server.modelReady && <span className="chip chip-warn" title="The server has no AI key yet">Agents offline</span>}
          <span className="chip" title={`Signed in until ${new Date(me.user.expiresAt).toLocaleTimeString()}`}>
            {me.user.name ?? "Signed in"} · {me.user.tier.replace("_", "-")}
          </span>
        </div>
      </header>
      {agent ? (
        <AgentRoom key={agent.slug} agent={agent} catalog={catalog} me={me} />
      ) : slug ? (
        <div className="center-screen">
          <h2>That agent doesn't exist</h2>
          <a className="btn" href="#/">Back to your team</a>
        </div>
      ) : (
        <Team catalog={catalog} me={me} />
      )}
    </div>
  );
}
