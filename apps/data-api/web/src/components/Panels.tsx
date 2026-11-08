import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Call, InboxItem, ReviewItem } from "./types";

const CHECK_LABELS: Record<string, string> = {
  "Draft is non-empty and within the 12,000-character limit": "Has content and isn't too long",
  "Draft claims no sent, saved, published or verified action": "Doesn't claim it sent or published anything",
  "Every factual number in the draft appears in the artist's supplied facts": "Every number comes from your facts",
  "Every name, title, link and handle in the draft appears in the artist's supplied facts or is generic music-industry vocabulary": "Every name and link comes from your facts",
  "Artist reviews and approves the draft before using it": "You approved it",
};

function FileView({ call, path, onClose }: { call: Call; path: string; onClose: () => void }) {
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    call("readFile", [path])
      .then((r) => {
        const res = r as { content: string | null; tooLarge: boolean };
        setContent(res.tooLarge ? "This file is too large to preview here." : res.content ?? "");
      })
      .catch((e: Error) => setError(e.message));
  }, [call, path]);
  return (
    <div className="file-view">
      <div className="file-view-head">
        <button className="btn btn-ghost" onClick={onClose}>← Back</button>
        <code>{path.replace("/workspace/", "")}</code>
      </div>
      {error ? <p className="error-text">{error}</p> : content === null ? <p className="muted">Loading…</p> : path.endsWith(".md") ? (
        <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown></div>
      ) : (
        <pre className="file-pre">{content}</pre>
      )}
    </div>
  );
}

export function ReviewPanel({ reviews, call, onRequestChanges }: { reviews: ReviewItem[]; call: Call; onRequestChanges: (title: string, note: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (viewing) return <FileView call={call} path={viewing} onClose={() => setViewing(null)} />;
  if (reviews.length === 0) {
    return (
      <div className="empty-panel">
        <h3>Nothing to review yet</h3>
        <p className="muted">When this agent finishes a draft (a pitch, a plan, a bio), it lands here with automatic fact checks. Nothing is final until you approve it.</p>
      </div>
    );
  }
  return (
    <ul className="reviews">
      {reviews.map((r) => {
        const failed = r.checks.filter((c) => c.state === "failed");
        return (
          <li key={r.id} className={`review review-${r.status}`}>
            <button className="review-head" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>
              <span className={`pill pill-${r.status}`}>{r.status === "pending" ? "Needs you" : r.status === "approved" ? "Approved" : "Changes asked"}</span>
              <strong>{r.title}</strong>
              <span className={`small ${failed.length ? "error-text" : "ok-text"}`}>{failed.length ? `${failed.length} check${failed.length > 1 ? "s" : ""} flagged` : "Checks passed"}</span>
            </button>
            {open === r.id && (
              <div className="review-body">
                <p>{r.summary}</p>
                <ul className="checks">
                  {r.checks.map((c) => (
                    <li key={c.criterion} className={c.state}>
                      <span aria-hidden="true">{c.state === "passed" ? "✓" : c.state === "failed" ? "✕" : "○"}</span>
                      <span>
                        {CHECK_LABELS[c.criterion] ?? c.criterion}
                        {c.rejectionReason && <span className="small error-text"> — {c.rejectionReason}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                <button className="btn btn-ghost" onClick={() => setViewing(r.status === "approved" ? r.path.replace("/deliverables/", "/approved/") : r.path)}>Read the draft</button>
                {r.status === "pending" && (
                  <div className="decide">
                    <textarea placeholder="What should change? (only needed for “Ask for changes”)" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
                    <div className="row">
                      <button
                        className="btn btn-primary"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          await call("decide", [r.id, "approve", note || undefined]).catch(() => undefined);
                          setNote("");
                          setBusy(false);
                        }}
                      >
                        Approve
                      </button>
                      <button
                        className="btn"
                        disabled={busy || !note.trim()}
                        onClick={async () => {
                          setBusy(true);
                          await call("decide", [r.id, "request_changes", note]).catch(() => undefined);
                          onRequestChanges(r.title, note);
                          setNote("");
                          setBusy(false);
                        }}
                      >
                        Ask for changes
                      </button>
                    </div>
                    {failed.length > 0 && <p className="small muted">The checks flag facts that aren't in what you told the agent. Confirm them in “My facts”, or ask for changes.</p>}
                  </div>
                )}
                {r.status === "approved" && <p className="small ok-text">Approved. A copy is in approved/{r.path.split("/").pop()}.</p>}
                {r.note && r.status !== "pending" && <p className="small muted">Your note: {r.note}</p>}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

interface Entry {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
}

export function FilesPanel({ call, version }: { call: Call; version: number }) {
  const [dir, setDir] = useState("/workspace");
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setError(null);
    call("listFiles", [dir])
      .then((e) => setEntries(e as Entry[]))
      .catch((e: Error) => setError(e.message));
  }, [call, dir, version]);
  if (viewing) return <FileView call={call} path={viewing} onClose={() => setViewing(null)} />;
  const crumbs = dir.split("/").filter(Boolean);
  return (
    <div className="files">
      <nav className="crumbs" aria-label="Folder">
        {crumbs.map((c, i) => {
          const path = "/" + crumbs.slice(0, i + 1).join("/");
          return (
            <span key={path}>
              {i > 0 && " / "}
              <button className="link" onClick={() => setDir(path)} disabled={path === dir}>{i === 0 ? "workspace" : c}</button>
            </span>
          );
        })}
      </nav>
      {error && <p className="error-text">{error}</p>}
      {entries && entries.length === 0 && <p className="muted small">This folder is empty.</p>}
      <ul className="file-list">
        {entries?.map((e) => (
          <li key={e.path}>
            <button onClick={() => (e.isDirectory ? setDir(e.path) : setViewing(e.path))}>
              <span aria-hidden="true">{e.isDirectory ? "📁" : "📄"}</span>
              <span className="fname">{e.name}</span>
              {!e.isDirectory && <span className="small muted">{e.size < 1024 ? `${e.size} B` : `${(e.size / 1024).toFixed(1)} KB`}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FactsPanel({ call }: { call: Call }) {
  const [text, setText] = useState<string | null>(null);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  useEffect(() => {
    call("getFacts", []).then((t) => setText(t as string)).catch(() => setText(""));
  }, [call]);
  return (
    <div className="facts">
      <p className="small muted">
        Your agents use only facts you give them. Write the ones you want this agent to rely on: name, genre, city, releases, numbers you can back up. The fact checker compares every draft against this page and your messages.
      </p>
      <textarea value={text ?? ""} disabled={text === null} onChange={(e) => { setText(e.target.value); setSaved("idle"); }} rows={16} aria-label="My facts" />
      <div className="row">
        <button
          className="btn btn-primary"
          disabled={text === null || saved === "saving"}
          onClick={async () => {
            setSaved("saving");
            try {
              await call("saveFacts", [text ?? ""]);
              setSaved("saved");
            } catch {
              setSaved("error");
            }
          }}
        >
          Save facts
        </button>
        <span className="small muted">{saved === "saved" ? "Saved." : saved === "error" ? "Couldn't save. Try again." : ""}</span>
      </div>
    </div>
  );
}

export function InboxPanel({ inbox, call, onStart }: { inbox: InboxItem[]; call: Call; onStart: (item: InboxItem) => void }) {
  const live = inbox.filter((i) => i.status !== "dismissed");
  if (live.length === 0) {
    return (
      <div className="empty-panel">
        <h3>No briefs from teammates</h3>
        <p className="muted">When another agent hands work to this one, the brief shows up here. You decide when it starts.</p>
      </div>
    );
  }
  return (
    <ul className="inbox">
      {live.map((i) => (
        <li key={i.id} className={`inbox-item ${i.status}`}>
          <p className="small muted">From {i.fromName} · {new Date(i.createdAt).toLocaleString()}</p>
          <p className="brief">{i.brief.length > 400 ? `${i.brief.slice(0, 400)}…` : i.brief}</p>
          <div className="row">
            {i.status === "new" ? (
              <button className="btn btn-primary" onClick={async () => { await call("setInboxStatus", [i.id, "started"]); onStart(i); }}>Start on this</button>
            ) : (
              <span className="pill pill-approved">Started</span>
            )}
            <button className="btn btn-ghost" onClick={() => call("setInboxStatus", [i.id, "dismissed"])}>Dismiss</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
