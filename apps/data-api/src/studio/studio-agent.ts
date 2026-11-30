/**
 * StudioAgent — a persistent, standalone Artispreneur agent.
 *
 * One Durable Object per (artist, agent): "<user-id>.<agent-slug>". Built on
 * Cloudflare's Think harness, it keeps, across restarts and devices:
 *   - the whole conversation (resumable streaming; refresh mid-answer is fine)
 *   - a private computer: a persistent /workspace filesystem (Cloudflare
 *     Computer), plus a sandboxed JavaScript runner when the account has
 *     Dynamic Workers (Workers Paid)
 *   - the agent's skills, loaded on demand (Agent Skills format)
 *   - a review queue: deliverables checked by code, approved by the artist
 *   - an inbox of briefs handed over by the artist's other agents
 *
 * It can read Artispreneur's public data (no contact details) and write in
 * its own workspace. It cannot send, post, sign, file or pay. Every turn's
 * model call goes through the Vercel AI Gateway (Vercel AI SDK).
 */
import { createGateway } from "@ai-sdk/gateway";
import { Workspace } from "@cloudflare/computer";
import { WorkerJavaScriptBackend } from "@cloudflare/computer/backends/worker-javascript";
import { Think, skills, type ThinkSession } from "@cloudflare/think";
import { callable, getAgentByName } from "agents";
import { tool, type ToolSet } from "ai";
import { z } from "zod";
import { PostgrestStore } from "../store";
import { findContacts, findEvents, findOpportunities, findVenues, schemas, searchAll } from "../tools";
import { getStudioAgent, STUDIO_AGENTS, type StudioAgentDef } from "./catalog";
import { buildSystemPrompt, skillEntries, WELCOME_FILES, type Capabilities } from "./prompt";
import { approvedPath, artistSources, createReview, decideReview, isDeliverablePath, MAX_DELIVERABLE_CHARS, type ReviewItem } from "./review";
import { agentInstanceName, parseInstanceName } from "./session";

/** The agents' code runner (Dynamic Workers, Workers Paid). On the free
 * plan the `worker_loaders` block is removed from wrangler.jsonc, so the
 * binding may not exist: read it as optional. */
export function codeRunner(env: Env): WorkerLoader | undefined {
  return (env as { LOADER?: WorkerLoader }).LOADER;
}

export interface InboxItem {
  id: string;
  from: string;
  fromName: string;
  brief: string;
  path: string;
  createdAt: string;
  status: "new" | "started" | "dismissed";
}

export interface StudioState {
  reviews: ReviewItem[];
  inbox: InboxItem[];
  capabilities: Capabilities | null;
  /** True once the welcome files were written. */
  initialized: boolean;
}

const FACTS_PATH = "/workspace/profile/facts.md";
const MAX_STEPS = 12;
const nameOf = (slug: string) => getStudioAgent(slug)?.name;

/** Plain text a person typed in this conversation (never agent text). */
function userTexts(messages: { role: string; parts?: { type: string; text?: string }[] }[]): string[] {
  return messages
    .filter((m) => m.role === "user")
    .flatMap((m) => (m.parts ?? []).filter((p) => p.type === "text" && typeof p.text === "string").map((p) => p.text as string));
}

export class StudioAgent extends Think<Env, StudioState> {
  initialState: StudioState = { reviews: [], inbox: [], capabilities: null, initialized: false };
  maxSteps = MAX_STEPS;

  /** The agent's computer. Files always; a JS runner when LOADER is bound. */
  override workspace = new Workspace({
    storage: this.ctx.storage,
    backends: codeRunner(this.env) ? [new WorkerJavaScriptBackend({ id: "js", loader: codeRunner(this.env)! })] : [],
  });

  // ---------------------------------------------------------------- identity

  private get identity(): { sub: string; def: StudioAgentDef } {
    const parsed = parseInstanceName(this.name);
    const def = parsed ? getStudioAgent(parsed.slug) : undefined;
    if (!parsed || !def) throw new Error(`unknown studio agent instance "${this.name}"`);
    return { sub: parsed.sub, def };
  }

  private get capabilities(): Capabilities {
    return {
      files: true,
      shell: Boolean(codeRunner(this.env)),
      data: Boolean(this.env.SUPABASE_URL && this.env.SUPABASE_ANON_KEY),
      handoffs: true,
    };
  }

  // -------------------------------------------------------- Think overrides

  override getModel() {
    if (!this.env.AI_GATEWAY_API_KEY) throw new Error("Agents are not switched on yet: AI_GATEWAY_API_KEY is missing on the server.");
    return createGateway({ apiKey: this.env.AI_GATEWAY_API_KEY })(this.env.STUDIO_MODEL || "anthropic/claude-sonnet-4.5");
  }

  override getSystemPrompt(): string {
    return buildSystemPrompt(this.identity.def, this.capabilities, nameOf);
  }

  override configureSession(session: ThinkSession) {
    return session
      .withContext("memory", {
        description: "Short notes you want to remember across conversations with this artist (preferences, decisions, what was tried). Facts about the artist belong in /workspace/profile/facts.md.",
        maxTokens: 1500,
      })
      .withCachedPrompt();
  }

  override getSkills() {
    const { def } = this.identity;
    return [
      skills.manifest({ id: `artispreneur:${def.slug}`, skills: skillEntries(def) }),
      // Skills the artist (or the agent) writes into /workspace/.agents/skills.
      skills.workspace(this.workspace),
    ];
  }

  override getTools(): ToolSet {
    const store = new PostgrestStore(this.env.SUPABASE_URL, this.env.SUPABASE_ANON_KEY, undefined);
    const dataTool = <S extends z.ZodTypeAny>(description: string, schema: S, run: (input: z.infer<S>) => Promise<unknown>) =>
      tool({ description, inputSchema: schema, execute: async (input: z.infer<S>) => {
        try {
          return await run(input);
        } catch (err) {
          return { error: err instanceof Error ? err.message : "data_unavailable" };
        }
      } });
    return {
      search_music_industry: dataTool("Search Artispreneur's verified directory (venues, press, radio, curators, labels), events and open opportunities. Cite each record's source.", schemas.search, (i) => searchAll(store, i)),
      find_venues: dataTool("Venues by city, state, genre or keyword. Public fields only.", schemas.venues, (i) => findVenues(store, i)),
      find_contacts: dataTool("Press, radio, curators, labels and studios by category, city, state, genre or keyword. Public fields only, never emails or phones.", schemas.contacts, (i) => findContacts(store, i)),
      find_events: dataTool("Upcoming events by city and date range (YYYY-MM-DD).", schemas.events, (i) => findEvents(store, i)),
      find_opportunities: dataTool("Open calls (grants, showcases, festivals, sync, residencies, jobs) that have not passed their deadline.", schemas.opportunities, (i) => findOpportunities(store, i)),
      submit_for_review: tool({
        description: "Put a finished draft in front of the artist. The file must already be saved under /workspace/deliverables/. Code checks it against the artist's own facts, then the artist approves or asks for changes.",
        inputSchema: z.object({
          path: z.string().describe("e.g. /workspace/deliverables/booking-pitch.md"),
          title: z.string().min(1).max(120),
          summary: z.string().min(1).max(500).describe("One or two sentences: what this is and what the artist should check."),
        }),
        execute: async (input) => this.submitForReview(input),
      }),
      hand_off: tool({
        description: "Send a written brief to another agent on this artist's team (for work outside your scope). The artist sees it in that agent's inbox and decides when it starts.",
        inputSchema: z.object({
          to: z.string().describe("The teammate's slug, e.g. epk-builder"),
          brief: z.string().min(20).max(4000).describe("Everything the teammate needs: the goal, facts the artist confirmed, files to read, and what done looks like."),
        }),
        execute: async (input) => this.handOff(input.to, input.brief),
      }),
    };
  }

  override async beforeTurn() {
    await this.ensureInitialized();
  }

  // ------------------------------------------------------------- internals

  private async ensureInitialized() {
    if (this.state.initialized) return;
    const { def } = this.identity;
    for (const [path, content] of Object.entries(WELCOME_FILES(def))) {
      if (!(await this.fileExists(path))) {
        await this.workspace.fs.mkdir(path.slice(0, path.lastIndexOf("/")), { recursive: true });
        await this.workspace.fs.writeFile(path, content);
      }
    }
    for (const dir of ["/workspace/deliverables", "/workspace/approved", "/workspace/notes", "/workspace/inbox"]) {
      await this.workspace.fs.mkdir(dir, { recursive: true });
    }
    this.setState({ ...this.state, initialized: true, capabilities: this.capabilities });
  }

  private async fileExists(path: string): Promise<boolean> {
    try {
      await this.workspace.fs.stat(path);
      return true;
    } catch {
      return false;
    }
  }

  private async readText(path: string): Promise<string> {
    return (await this.fileExists(path)) ? await this.workspace.fs.readFile(path, "utf8") : "";
  }

  async submitForReview(input: { path: string; title: string; summary: string }) {
    if (!isDeliverablePath(input.path)) return { error: "Save the draft under /workspace/deliverables/ (a .md, .txt, .csv, .json or .html file) first." };
    if (!(await this.fileExists(input.path))) return { error: `No file at ${input.path}. Write it first.` };
    const content = (await this.readText(input.path)).slice(0, MAX_DELIVERABLE_CHARS + 1);
    const sources = artistSources(await this.readText(FACTS_PATH), userTexts(this.messages as never));
    const item = createReview({ id: crypto.randomUUID(), path: input.path, title: input.title, summary: input.summary, agent: this.identity.def.slug, content, sources });
    const reviews = [item, ...this.state.reviews.filter((r) => !(r.path === item.path && r.status === "pending"))].slice(0, 100);
    this.setState({ ...this.state, reviews });
    const failed = item.checks.filter((c) => c.state === "failed");
    return {
      submitted: true,
      review_id: item.id,
      automatic_checks: failed.length ? `${failed.length} check(s) failed: ${failed.map((c) => c.rejectionReason).join("; ")}` : "All automatic fact checks passed.",
      next: failed.length
        ? "Tell the artist exactly what the checks flagged and offer to fix it, or ask them to confirm those facts."
        : "Tell the artist the draft is waiting in their Review tab.",
    };
  }

  async handOff(to: string, brief: string) {
    const { sub, def } = this.identity;
    const target = getStudioAgent(to);
    if (!target) return { error: `No agent "${to}". Teammates: ${def.handoffs.map((h) => h.to).join(", ")}` };
    if (to === def.slug) return { error: "You cannot hand off to yourself." };
    const stub = await getAgentByName(this.env.StudioAgent, agentInstanceName(sub, to));
    const item = await stub.receiveHandoff(def.slug, brief);
    return { handed_off: true, to: target.name, inbox_item: item.id, note: `Tell the artist the brief is in ${target.name}'s inbox.` };
  }

  /** RPC from a teammate agent (same artist only: the name carries the user). */
  async receiveHandoff(from: string, brief: string): Promise<InboxItem> {
    await this.ensureInitialized();
    const sender = getStudioAgent(from);
    if (!sender) throw new Error("unknown sender");
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const path = `/workspace/inbox/${createdAt.slice(0, 10)}-from-${from}-${id.slice(0, 8)}.md`;
    await this.workspace.fs.writeFile(path, `# Brief from ${sender.name}\n\n${brief}\n`);
    const item: InboxItem = { id, from, fromName: sender.name, brief: brief.slice(0, 4000), path, createdAt, status: "new" };
    this.setState({ ...this.state, inbox: [item, ...this.state.inbox].slice(0, 50) });
    return item;
  }

  // ------------------------------------------ callables used by the Studio UI

  @callable()
  async overview() {
    await this.ensureInitialized();
    const { def } = this.identity;
    return { slug: def.slug, name: def.name, capabilities: this.capabilities, model: this.env.STUDIO_MODEL || "anthropic/claude-sonnet-4.5", modelReady: Boolean(this.env.AI_GATEWAY_API_KEY) };
  }

  @callable()
  async listFiles(dir = "/workspace") {
    if (!dir.startsWith("/workspace")) throw new Error("outside workspace");
    const entries = await this.workspace.fs.readdir(dir, { limit: 500 });
    return entries
      .filter((e) => !e.name.startsWith(".") || e.name === ".agents")
      .map((e) => ({ name: e.name, path: `${dir.replace(/\/$/, "")}/${e.name}`, isDirectory: e.isDirectory, size: e.size, mtime: e.mtime }))
      .sort((a, b) => Number(b.isDirectory) - Number(a.isDirectory) || a.name.localeCompare(b.name));
  }

  @callable()
  async readFile(path: string) {
    if (!path.startsWith("/workspace/") || path.includes("..")) throw new Error("outside workspace");
    const stat = await this.workspace.fs.stat(path);
    if (stat.size > 512_000) return { path, content: null, tooLarge: true };
    return { path, content: await this.workspace.fs.readFile(path, "utf8"), tooLarge: false };
  }

  @callable()
  async getFacts() {
    await this.ensureInitialized();
    return this.readText(FACTS_PATH);
  }

  @callable()
  async saveFacts(text: string) {
    if (text.length > 20_000) throw new Error("facts are limited to 20,000 characters");
    await this.ensureInitialized();
    await this.workspace.fs.writeFile(FACTS_PATH, text);
    return { saved: true };
  }

  @callable()
  async decide(reviewId: string, decision: "approve" | "request_changes", note?: string) {
    const item = this.state.reviews.find((r) => r.id === reviewId);
    if (!item) throw new Error("review not found");
    const { sub } = this.identity;
    const next = decideReview(item, decision, sub, note ?? null);
    if (decision === "approve" && (await this.fileExists(item.path))) {
      const target = approvedPath(item.path);
      await this.workspace.fs.mkdir(target.slice(0, target.lastIndexOf("/")), { recursive: true });
      await this.workspace.fs.writeFile(target, await this.readText(item.path));
    }
    this.setState({ ...this.state, reviews: this.state.reviews.map((r) => (r.id === reviewId ? next : r)) });
    return next;
  }

  // ------------------------------------------------------------------------
  // Local QA hooks. They run the SAME code paths the model's tools use
  // (submit_for_review, hand_off) so the review queue and hand-offs can be
  // tested without an AI key. Refused unless STUDIO_DEV_MODE is "true",
  // which is only ever set in a local .dev.vars.
  private assertDevMode() {
    if (this.env.STUDIO_DEV_MODE !== "true") throw new Error("not available");
  }

  @callable()
  async devSubmitDeliverable(path: string, content: string, title: string, summary: string) {
    this.assertDevMode();
    await this.ensureInitialized();
    if (!isDeliverablePath(path)) throw new Error("path must be under /workspace/deliverables/");
    await this.workspace.fs.writeFile(path, content);
    return this.submitForReview({ path, title, summary });
  }

  @callable()
  async devHandOff(to: string, brief: string) {
    this.assertDevMode();
    return this.handOff(to, brief);
  }

  @callable()
  async setInboxStatus(id: string, status: "started" | "dismissed") {
    this.setState({ ...this.state, inbox: this.state.inbox.map((i) => (i.id === id ? { ...i, status } : i)) });
    return { ok: true };
  }
}

/** Agents the Studio may open: every compiled agent. */
export const STUDIO_AGENT_SLUGS = new Set(STUDIO_AGENTS.map((a) => a.slug));
