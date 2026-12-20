import { NextResponse } from "next/server";
import { searchTalentIndex, TalentIndexUnavailable } from "@/lib/talent-index/server";
import { assertPublicPayload } from "@/lib/talent-index/privacy";

/** GET /api/talent-index/search: public discovery. No contact values, ever. */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  try {
    const result = await searchTalentIndex({
      q: params.get("q") ?? undefined,
      entityType: params.get("entity_type") ?? undefined,
      role: params.get("role") ?? undefined,
      genre: params.get("genre") ?? undefined,
      skill: params.get("skill") ?? undefined,
      instrument: params.get("instrument") ?? undefined,
      city: params.get("city") ?? undefined,
      region: params.get("region") ?? undefined,
      countryCode: params.get("country") ?? undefined,
      organization: params.get("organization") ?? undefined,
      language: params.get("language") ?? undefined,
      availability: params.get("availability") ?? undefined,
      verifiedOnly: params.get("verified") === "true",
      contactRouteOnly: params.get("contact_route") === "true",
      sort: (params.get("sort") as "relevance" | "name" | "completeness" | "freshness" | null) ?? undefined,
      limit: params.get("limit") ? parseInt(params.get("limit") as string, 10) : undefined,
      offset: params.get("offset") ? parseInt(params.get("offset") as string, 10) : undefined,
    });
    assertPublicPayload(result);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof TalentIndexUnavailable) {
      return NextResponse.json({ error: error.message, results: [], total: 0, facets: {} }, { status: 503 });
    }
    return NextResponse.json({ error: "Talent Index search failed." }, { status: 502 });
  }
}
