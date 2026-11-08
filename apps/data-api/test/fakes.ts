/** Test doubles: a fake Supabase store and a fake model. No network. */
import type { DirectoryRow, SpineRow } from "../src/envelope";
import type { DirectoryQuery, IssueInput, Page, SpineQuery, SpineStore } from "../src/store";

/** Rows deliberately carry contact columns and contact text, to prove the
 * API strips them even if the database view ever stopped doing so. */
export const ROWS: DirectoryRow[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Test Room",
    category: "Venues",
    city: "Chicago",
    state: "IL",
    genre: ["indie"],
    url: "https://test-room.example",
    description: "Book us at booking@test-room.example or (312) 555-0199. Capacity 250.",
    verified: true,
    source: "fixture",
    verification_status: "valid",
    last_verified_at: new Date().toISOString(),
    contact_email: "leak@test-room.example",
    contact_phone: "+1 312 555 0100",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Test Press Desk",
    category: "Press",
    city: "Chicago",
    state: "IL",
    genre: [],
    url: null,
    description: null,
    verified: false,
    source: null,
    verification_status: "unchecked",
    last_verified_at: null,
    contact_email: "editor@press.example",
  },
];

export class FakeStore implements SpineStore {
  queries: DirectoryQuery[] = [];
  issues: IssueInput[] = [];
  events: SpineRow[] | "missing" = "missing";

  async searchDirectory(q: DirectoryQuery): Promise<Page<DirectoryRow>> {
    this.queries.push(q);
    const rows = ROWS.filter((r) => (q.categories ? q.categories.includes(r.category) : true))
      .filter((r) => (q.excludeCategories ? !q.excludeCategories.includes(r.category) : true));
    return { rows: rows.slice(q.offset, q.offset + q.limit), total: rows.length };
  }
  async getDirectoryRow(id: string) {
    return ROWS.find((r) => r.id === id) ?? null;
  }
  async listEvents(_q: SpineQuery): Promise<Page<SpineRow>> {
    return this.events === "missing" ? { rows: [], total: 0, unavailable: "spine_events_public is not live yet" } : { rows: this.events, total: this.events.length };
  }
  async listOpportunities(_q: SpineQuery): Promise<Page<SpineRow>> {
    return { rows: [], total: 0, unavailable: "spine_opportunities_public is not live yet" };
  }
  async insertIssue(issue: IssueInput) {
    this.issues.push(issue);
    return { id: "33333333-3333-4333-8333-333333333333" };
  }
}
