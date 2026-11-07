import { useAgentChat } from "@cloudflare/think/react";
import { useAgent } from "agents/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getToken, type AgentCard, type Catalog, type Me } from "../session";
import { Avatar } from "./Avatar";
import { Chat } from "./Chat";
import { FactsPanel, FilesPanel, InboxPanel, ReviewPanel } from "./Panels";
import type { StudioState } from "./types";

type Tab = "review" | "files" | "facts" | "inbox";

export function AgentRoom({ agent, catalog, me }: { agent: AgentCard; catalog: Catalog; me: Me }) {
  const [state, setState] = useState<StudioState | null>(null);
  const [tab, setTab] = useState<Tab>("review");
  const [showInfo, setShowInfo] = useState(false);
  /** Phones show one area at a time: the chat or the workspace panel. */
  const [mobilePanel, setMobilePanel] = useState(false);
  const [draft, setDraft] = useState("");
  const [filesVersion, setFilesVersion] = useState(0);

  const conn = useAgent<StudioState>({
    agent: "studio-agent",
    name: `${me.user.id}.${agent.slug}`,
    query: { token: getToken() ?? "" },
    onStateUpdate: (s) => setState(s),
  });
  const chat = useAgentChat({ agent: conn });
  const byName = useMemo(() => new Map(catalog.agents.map((a) => [a.slug, a])), [catalog.agents]);

  // Refresh the file list whenever the agent finishes a turn.
  useEffect(() => {
    if (!chat.isStreaming) setFilesVersion((v) => v + 1);
  }, [chat.isStreaming, chat.messages.length]);

  const send = useCallback(
    (text: string) => {
      const t = text.trim();
      if (!t) return;
      void chat.sendMessage({ text: t });
      setDraft("");
    },
    [chat],
  );

  const pending = state?.reviews.filter((r) => r.status === "pending").length ?? 0;
  const newInbox = state?.inbox.filter((i) => i.status === "new").length ?? 0;
  const caps = state?.capabilities;
  const offline = !me.server.modelReady;

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "review", label: "Review", badge: pending },
    { id: "files", label: "Files" },
    { id: "facts", label: "My facts" },
    { id: "inbox", label: "Inbox", badge: newInbox },
  ];

  return (
    <main className={`room ${mobilePanel ? "show-panel" : ""}`}>
      <aside className={`room-info ${showInfo ? "open" : ""}`} aria-label={`About ${agent.name}`}>
        <a className="back" href="#/">← Your team</a>
        <div className="room-id">
          <Avatar name={agent.name} slug={agent.slug} size={64} />
          <h1>{agent.name}</h1>
          <p className="small muted">
            {agent.team === "artist" ? "Artist Team" : "Label Team"} · {agent.department}
          </p>
        </div>
        <p className="mission">{agent.mission}</p>

        <h2 className="side-h">This agent's computer</h2>
        <ul className="caps">
          <li className="on"><b>Files</b> Private workspace that's saved between visits</li>
          <li className={caps?.shell ? "on" : "off"}><b>Code runner</b> {caps?.shell ? "Runs JavaScript on its files in a sandbox" : "Not switched on for this account"}</li>
          <li className={caps?.data ? "on" : "off"}><b>Industry data</b> {caps?.data ? "Venues, press, curators, events, opportunities" : "Directory not connected on this server"}</li>
          <li className="on"><b>Teamwork</b> Can hand a brief to a teammate</li>
        </ul>
        <h2 className="side-h">It will never</h2>
        <ul className="nevers">
          <li>Send emails or DMs, or post for you</li>
          <li>Sign, file, pay or log into your accounts</li>
          <li>Invent stats, credits, contacts or quotes</li>
        </ul>

        <h2 className="side-h">Skills</h2>
        <p className="small muted side-note">Click one to start a request with it.</p>
        <ul className="skills">
          {agent.skills.map((s) => (
            <li key={s.name}>
              <button
                title={s.description}
                onClick={() => {
                  setDraft(`Use your "${s.title}" skill. Here's my situation: `);
                  setShowInfo(false);
                  document.getElementById("composer")?.focus();
                }}
              >
                {s.kind === "specialist" ? "◆ " : ""}
                {s.title}
              </button>
            </li>
          ))}
        </ul>

        {agent.handoffs.length > 0 && (
          <>
            <h2 className="side-h">Hands work to</h2>
            <ul className="handoffs">
              {agent.handoffs.map((h) => (
                <li key={h.to + h.when}>
                  <a href={`#/agent/${h.to}`}>{byName.get(h.to)?.name ?? h.to}</a>
                  <span className="small muted"> · {h.when}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>

      <section className="room-chat" aria-label={`Chat with ${agent.name}`}>
        <div className="room-chat-head">
          <button className="btn btn-ghost only-mobile" onClick={() => setShowInfo((v) => !v)} aria-expanded={showInfo}>
            {showInfo ? "Close" : "About"}
          </button>
          <div className="presence">
            <span className={`dot ${chat.connectionError ? "bad" : conn.readyState === 1 ? "good" : "wait"}`} aria-hidden="true" />
            <span>{chat.connectionError ? "Disconnected, retrying…" : chat.isStreaming ? `${agent.name} is working…` : conn.readyState === 1 ? <>Connected<span className="hide-sm"> · saved automatically</span></> : "Connecting…"}</span>
          </div>
          <button className="btn btn-ghost only-mobile" onClick={() => setMobilePanel(true)}>
            Workspace{pending + newInbox > 0 ? <span className="badge">{pending + newInbox}</span> : null}
          </button>
          <button className="btn btn-ghost" onClick={() => { if (confirm("Clear this conversation? Files, facts and reviews are kept.")) chat.clearHistory(); }} disabled={chat.messages.length === 0}>
            New chat
          </button>
        </div>
        {offline && (
          <div className="banner banner-warn" role="status">
            Agents can't answer yet: the AI service isn't connected on this server. You can still browse files, edit your facts and review drafts.
          </div>
        )}
        <Chat
          agent={agent}
          messages={chat.messages}
          status={chat.status}
          error={chat.error ?? null}
          isStreaming={chat.isStreaming}
          disabled={offline}
          draft={draft}
          setDraft={setDraft}
          onSend={send}
          onStop={() => chat.stop()}
          nameOf={(slug) => byName.get(slug)?.name ?? slug}
        />
      </section>

      <aside className="room-panel" aria-label="Workspace">
        <div className="tabs" role="tablist">
          <button className="only-mobile back-to-chat" onClick={() => setMobilePanel(false)}>← Chat</button>
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
              {t.label}
              {t.badge ? <span className="badge">{t.badge}</span> : null}
            </button>
          ))}
        </div>
        <div className="panel-body">
          {tab === "review" && (
            <ReviewPanel
              reviews={state?.reviews ?? []}
              call={conn.call}
              onRequestChanges={(title, note) => { send(`I reviewed "${title}" and want changes: ${note}`); setMobilePanel(false); }}
            />
          )}
          {tab === "files" && <FilesPanel call={conn.call} version={filesVersion} />}
          {tab === "facts" && <FactsPanel call={conn.call} />}
          {tab === "inbox" && (
            <InboxPanel
              inbox={state?.inbox ?? []}
              call={conn.call}
              onStart={(item) => { send(`${item.fromName} handed this to you. Please take it from here:\n\n${item.brief}`); setMobilePanel(false); }}
            />
          )}
        </div>
      </aside>
    </main>
  );
}
