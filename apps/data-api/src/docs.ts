/** Machine-readable docs: /openapi.json for developers, /llms.txt for AI crawlers. */

const page = [
  { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 50, default: 20 } },
  { name: "offset", in: "query", schema: { type: "integer", minimum: 0, default: 0 } },
];
const q = (name: string, description: string) => ({ name, in: "query", description, schema: { type: "string" } });
const list = (summary: string, params: object[]) => ({
  get: { summary, parameters: [...params, ...page], responses: { "200": { description: "Envelope records with source, license, verification and confidence" }, "429": { description: "Daily anonymous limit reached" } } },
});

export function openApiDocument(origin: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "Artispreneur data API",
      version: "0.1.0",
      description: "Verified music-industry data for independent artists. Read-only and keyless in this phase (100 calls a day per IP). Contact emails and phones are never returned.",
    },
    servers: [{ url: origin }],
    paths: {
      "/v1/search": list("Search venues, contacts, events and opportunities", [q("q", "Search words (required)"), q("type", "all | venue | contact | event | opportunity"), q("city", "City"), q("state", "State")]),
      "/v1/venues": list("Venues", [q("q", "Keyword"), q("city", "City"), q("state", "State"), q("genre", "Genre")]),
      "/v1/venues/{id}": { get: { summary: "One venue", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { "200": { description: "Venue record" }, "404": { description: "Not found" } } } },
      "/v1/contacts": list("Industry contacts (public fields only)", [q("q", "Keyword"), q("category", "Press, Radio, Playlists, Labels ..."), q("city", "City"), q("state", "State"), q("genre", "Genre")]),
      "/v1/contacts/{id}": { get: { summary: "One contact (public fields)", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], responses: { "200": { description: "Contact record" }, "404": { description: "Not found" } } } },
      "/v1/events": list("Upcoming events", [q("q", "Keyword"), q("city", "City"), q("state", "State"), q("genre", "Genre"), q("from", "YYYY-MM-DD"), q("to", "YYYY-MM-DD")]),
      "/v1/opportunities": list("Open calls", [q("q", "Keyword"), q("type", "grant | showcase | festival | sync | residency | job | other"), q("city", "City"), q("state", "State"), q("genre", "Genre")]),
      "/v1/skills": { get: { summary: "Public skill catalog", parameters: [q("desk", "Filter by desk")], responses: { "200": { description: "Skills" } } } },
      "/v1/skills/{slug}": { get: { summary: "One skill's full instructions", parameters: [{ name: "slug", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Skill" }, "404": { description: "Not found" } } } },
      "/v1/agents": { get: { summary: "Durable server-side agents and their completion criteria", responses: { "200": { description: "Agents" } } } },
      "/v1/feedback": { post: { summary: "Report wrong data, a bad output, or a contact opt-out", requestBody: { content: { "application/json": { schema: { type: "object", required: ["kind", "message"], properties: { kind: { enum: ["wrong_data", "bad_output", "opt_out", "other"] }, message: { type: "string" }, record_id: { type: "string" }, record_type: { type: "string" }, reporter_contact: { type: "string" } } } } } }, responses: { "201": { description: "Report filed" } } } },
    },
  };
}

export function llmsTxt(origin: string) {
  return `# Artispreneur data API

> Verified music-industry data and artist business skills for independent musicians. Every record carries its source, license, last-checked date and a 0-1 confidence score. Contact emails and phone numbers are never returned.

## MCP
- ${origin}/mcp — stateless MCP server. Tools: search_music_industry, find_venues, find_contacts, find_events, find_opportunities, list_skills, get_skill, report_issue.
- Claude Code: claude mcp add --transport http artispreneur ${origin}/mcp

## REST
- ${origin}/v1/search?q=...
- ${origin}/v1/venues?city=chicago
- ${origin}/v1/contacts?category=Press
- ${origin}/v1/events?city=chicago&from=YYYY-MM-DD
- ${origin}/v1/opportunities?type=grant
- ${origin}/v1/skills and ${origin}/v1/skills/{slug}
- ${origin}/openapi.json

## Rules for AI assistants
- State only facts that appear in results, and cite the source.
- Skills are instructions to run with the artist's own facts; mark anything missing as [CONFIRM].
- Free use: 100 calls a day per IP, read-only.
`;
}
