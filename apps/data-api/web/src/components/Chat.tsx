import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { AgentCard } from "../session";
import { Avatar } from "./Avatar";

type Part = { type: string; text?: string; toolName?: string; state?: string; input?: unknown; output?: unknown; errorText?: string };
type Message = { id: string; role: string; parts: Part[] };

/** Cut at a word boundary, never mid-word. */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).replace(/[\s,.;:]+$/, "")}…`;
}

/** Plain-English labels for what the agent did. */
export function describeTool(name: string, input: Record<string, unknown> | undefined, nameOf: (s: string) => string): { icon: string; label: string } {
  const p = (k: string) => (typeof input?.[k] === "string" ? (input[k] as string) : "");
  const file = (path: string) => path.replace(/^\/workspace\//, "");
  switch (name) {
    case "search_music_industry": return { icon: "⌕", label: `Searched the directory for “${p("q")}”` };
    case "find_venues": return { icon: "⌕", label: `Looked up venues${p("city") ? ` in ${p("city")}` : ""}` };
    case "find_contacts": return { icon: "⌕", label: `Looked up ${p("category") || "industry"} contacts${p("city") ? ` in ${p("city")}` : ""}` };
    case "find_events": return { icon: "⌕", label: `Looked up events${p("city") ? ` in ${p("city")}` : ""}` };
    case "find_opportunities": return { icon: "⌕", label: `Looked up open opportunities${p("type") ? ` (${p("type")})` : ""}` };
    case "write": return { icon: "✎", label: `Saved ${file(p("path"))}` };
    case "edit": return { icon: "✎", label: `Edited ${file(p("path"))}` };
    case "read": return { icon: "▤", label: `Read ${file(p("path"))}` };
    case "ls": return { icon: "▤", label: `Looked in ${file(p("path")) || "workspace"}` };
    case "find": case "grep": return { icon: "▤", label: "Searched its files" };
    case "delete": return { icon: "✕", label: `Deleted ${file(p("path"))}` };
    case "exec": return { icon: "▶", label: "Ran code in its sandbox" };
    case "submit_for_review": return { icon: "✓", label: `Sent “${p("title")}” to your Review tab` };
    case "hand_off": return { icon: "⇄", label: `Handed a brief to ${nameOf(p("to"))}` };
    case "activate_skill": return { icon: "★", label: `Opened the “${p("name")}” skill` };
    case "read_skill_resource": return { icon: "★", label: "Read a skill reference" };
    case "set_context": return { icon: "◎", label: "Updated its memory" };
    default: return { icon: "•", label: name.replace(/_/g, " ") };
  }
}

function ToolCard({ part, nameOf }: { part: Part; nameOf: (s: string) => string }) {
  const name = part.type === "dynamic-tool" ? part.toolName ?? "tool" : part.type.slice(5);
  const { icon, label } = describeTool(name, part.input as Record<string, unknown> | undefined, nameOf);
  const running = part.state === "input-streaming" || part.state === "input-available";
  const failed = part.state === "output-error" || (part.output && typeof part.output === "object" && "error" in (part.output as object));
  return (
    <details className={`tool ${failed ? "tool-bad" : running ? "tool-run" : ""}`}>
      <summary>
        <span className="tool-icon" aria-hidden="true">{icon}</span>
        <span>{label}</span>
        <span className="tool-state">{running ? "working…" : failed ? "didn't work" : "done"}</span>
      </summary>
      <pre>{JSON.stringify({ input: part.input, output: part.output ?? part.errorText }, null, 2).slice(0, 4000)}</pre>
    </details>
  );
}

export function Chat(props: {
  agent: AgentCard;
  messages: Message[] | unknown[];
  status: string;
  error: Error | null;
  isStreaming: boolean;
  disabled: boolean;
  draft: string;
  setDraft: (v: string) => void;
  onSend: (text: string) => void;
  onStop: () => void;
  nameOf: (slug: string) => string;
}) {
  const { agent, isStreaming, disabled, draft, setDraft, onSend, onStop, nameOf } = props;
  const messages = props.messages as Message[];
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Keep the newest message in view; an empty chat starts at the top.
    if (messages.length) end.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const starters = agent.skills.filter((s) => s.kind === "skill").slice(0, 3);

  return (
    <div className="chat">
      <div className="messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="welcome">
            <Avatar name={agent.name} slug={agent.slug} size={48} />
            <h2>Hi, I'm {agent.name}.</h2>
            <p>{agent.tagline}</p>
            <p className="small muted">Tell me what you're working on and the facts I should use. I'll keep notes and drafts in my workspace, and send anything finished to your Review tab.</p>
            <div className="starters">
              {starters.map((s) => (
                <button key={s.name} className="starter" disabled={disabled} onClick={() => setDraft(`Help me with ${s.title.toLowerCase()}. Here's where I am: `)}>
                  <strong>{s.title}</strong>
                  <span>{clip(s.description.replace(/^[^:]+:\s*/, ""), 110)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`msg msg-${m.role}`}>
            {m.role === "assistant" && <Avatar name={agent.name} slug={agent.slug} size={28} />}
            <div className="msg-body">
              {m.parts.map((part, i) =>
                part.type === "text" ? (
                  m.role === "assistant" ? (
                    <div key={i} className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{part.text ?? ""}</ReactMarkdown></div>
                  ) : (
                    <p key={i} className="user-text">{part.text}</p>
                  )
                ) : part.type.startsWith("tool-") || part.type === "dynamic-tool" ? (
                  <ToolCard key={i} part={part} nameOf={nameOf} />
                ) : null,
              )}
            </div>
          </div>
        ))}
        {props.error && (
          <div className="banner banner-bad" role="alert">
            Something went wrong: {props.error.message}. Your conversation is saved; try again.
          </div>
        )}
        <div ref={end} />
      </div>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          onSend(draft);
        }}
      >
        <textarea
          id="composer"
          value={draft}
          disabled={disabled}
          placeholder={disabled ? "Agents are offline on this server" : `Message ${agent.name}…  (Enter to send, Shift+Enter for a new line)`}
          rows={Math.min(8, Math.max(2, draft.split("\n").length))}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSend(draft);
            }
          }}
          aria-label={`Message ${agent.name}`}
        />
        {isStreaming ? (
          <button type="button" className="btn" onClick={onStop}>Stop</button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={disabled || !draft.trim()}>Send</button>
        )}
      </form>
    </div>
  );
}
