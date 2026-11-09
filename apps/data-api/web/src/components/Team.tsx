import { useMemo, useState } from "react";
import type { AgentCard, Catalog, Me } from "../session";
import { Avatar } from "./Avatar";

function matches(a: AgentCard, q: string): boolean {
  if (!q) return true;
  const hay = `${a.name} ${a.department} ${a.tagline} ${a.skills.map((s) => s.title).join(" ")}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
}

export function Team({ catalog, me }: { catalog: Catalog; me: Me }) {
  const [teamId, setTeamId] = useState<"artist" | "label">(() => {
    try {
      return (localStorage.getItem("ap-studio-team") as "artist" | "label") || "artist";
    } catch {
      return "artist";
    }
  });
  const [q, setQ] = useState("");
  const team = catalog.teams.find((t) => t.id === teamId)!;
  const byName = new Map(catalog.agents.map((a) => [a.slug, a.name]));

  const groups = useMemo(() => {
    const list = catalog.agents.filter((a) => (q ? true : a.team === teamId && a.slug !== team.lead)).filter((a) => matches(a, q));
    const map = new Map<string, AgentCard[]>();
    for (const a of list) {
      // The Artist Team is small (one agent per job), so it shows as one grid.
      // The Label Team is grouped by department, like a real label's org chart.
      const key = q ? (a.team === "artist" ? "Artist Team" : "Label Team") : a.team === "artist" ? "Your specialists" : a.department;
      map.set(key, [...(map.get(key) ?? []), a]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [catalog.agents, teamId, q, team.lead]);

  const lead = catalog.agents.find((a) => a.slug === team.lead);
  const pick = (id: "artist" | "label") => {
    setTeamId(id);
    try {
      localStorage.setItem("ap-studio-team", id);
    } catch {
      /* ignore */
    }
  };

  return (
    <main className="team-page">
      <section className="team-hero">
        <div>
          <h1>Your team{me.user.name ? `, ${me.user.name.split(" ")[0]}` : ""}</h1>
          <p className="lead">
            {catalog.agents.length} agents, each with its own memory, files and skills. Open one to start a project. They remember everything you tell them, and pass work to each other when you say so.
          </p>
        </div>
        <ul className="how-it-works" aria-label="How it works">
          <li><strong>1</strong> Tell an agent your goal and your facts.</li>
          <li><strong>2</strong> It works in its own computer and saves drafts as files.</li>
          <li><strong>3</strong> You review every draft. Nothing is sent or published for you.</li>
        </ul>
      </section>

      <div className="team-controls">
        <div className="segmented" role="tablist" aria-label="Team">
          {catalog.teams.map((t) => (
            <button key={t.id} role="tab" aria-selected={!q && t.id === teamId} className={!q && t.id === teamId ? "on" : ""} onClick={() => { setQ(""); pick(t.id); }}>
              {t.name} <span className="count">{catalog.agents.filter((a) => a.team === t.id).length}</span>
            </button>
          ))}
        </div>
        <input className="search" type="search" placeholder="Search agents and skills (e.g. playlist, royalties, tour)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search agents" />
      </div>

      {!q && <p className="team-desc muted">{team.description}</p>}

      {!q && lead && (
        <a className="lead-card" href={`#/agent/${lead.slug}`}>
          <Avatar name={lead.name} slug={lead.slug} size={56} />
          <div>
            <span className="eyebrow">Start here · Team lead</span>
            <h2>{lead.name}</h2>
            <p>{lead.tagline}</p>
          </div>
          <span className="btn btn-primary">Open</span>
        </a>
      )}

      {groups.length === 0 && <p className="empty">No agent matches “{q}”. Try a job like “press”, “tour” or “royalties”.</p>}

      {groups.map(([dept, agents]) => (
        <section key={dept} className="dept">
          <h3>{dept}</h3>
          <div className="grid">
            {agents.map((a) => (
              <a key={a.slug} className="agent-card" href={`#/agent/${a.slug}`}>
                <div className="agent-card-head">
                  <Avatar name={a.name} slug={a.slug} />
                  <div>
                    <h4>{a.name}</h4>
                    {a.reportsTo && <p className="small muted">Reports to {byName.get(a.reportsTo) ?? a.reportsTo}</p>}
                  </div>
                </div>
                <p className="tagline">{a.tagline}</p>
                <div className="agent-card-foot">
                  <span>{a.skills.filter((s) => s.kind === "skill").length} skills</span>
                  {a.skills.some((s) => s.kind === "specialist") && <span>{a.skills.filter((s) => s.kind === "specialist").length} specialists</span>}
                  <span className="open">Open →</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
