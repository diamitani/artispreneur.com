import {catalogScopeError} from "@/lib/catana/workspace-safety";
import { NextRequest, NextResponse } from "next/server";
import { ARTISPRENEUR_MCP_MANIFEST, ARTISPRENEUR_MCP_TOOLS } from "@/lib/mcp/registry";
import { searchDirectory } from "@/lib/directory";
import { buildContract } from "@/lib/contracts/engine";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(ARTISPRENEUR_MCP_MANIFEST);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tool, arguments: args = {} } = body;

    if (!tool || typeof tool !== "string") {
      return NextResponse.json({ error: "Missing or invalid tool name." }, { status: 400 });
    }

    if (tool === "search_directory") {
      if (!isSupabaseConfigured()) {
        return NextResponse.json({ error: "Supabase directory database not configured." }, { status: 503 });
      }
      const sb = createServiceClient();
      const user = await getRequestUser();
      const page = await searchDirectory(
        sb,
        {
          category: args.category || "press",
          q: args.query || "",
          limit: Math.min(Number(args.limit) || 10, 50),
        },
        { authed: Boolean(user) }
      );
      return NextResponse.json({ results: page.results, total: page.total });
    }

    if (tool === "create_contract_document") {
      const contract = buildContract(args.contractSlug, args.variables || {});
      if (!contract) {
        return NextResponse.json({ error: "Contract template not found." }, { status: 404 });
      }
      return NextResponse.json({ contract });
    }

    if (tool === "lookup_music_catalog") {
      const user = await getRequestUser();
      if (!user) {
        return NextResponse.json({ error: "Authenticated user session required for catalog lookups." }, { status: 401 });
      }
      const sb = createServiceClient();
  const scopeError=await catalogScopeError(sb,user.id);
  if(scopeError)return NextResponse.json(scopeError,{status:scopeError.status});
      let query = sb.from("catalog_tracks").select("id, title, isrc, duration_seconds, musical_key, bpm, primary_genre, status").eq("user_id", user.id);
      if (args.trackTitle) {
        query = query.ilike("title", `%${args.trackTitle}%`);
      }
      if (args.isrc) {
        query = query.eq("isrc", args.isrc);
      }
      const { data, error } = await query.limit(10);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ tracks: data });
    }

    return NextResponse.json({ error: `Tool '${tool}' is not recognized in Artispreneur MCP.` }, { status: 404 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "MCP execution failure." }, { status: 500 });
  }
}
