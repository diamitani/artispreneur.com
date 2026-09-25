import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { parseImportedContent } from "@/lib/agent/portability";
import { dbError } from "@/lib/desks/server";
import { DESK_KINDS } from "@/lib/desks/config";

export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to import an agent or skill." }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }

  let rawContent = "";
  try {
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (file && typeof file === "object" && "text" in file) {
        rawContent = await (file as Blob).text();
      }
    } else {
      const body = await req.json();
      rawContent = typeof body === "string" ? body : JSON.stringify(body);
    }
  } catch (err: any) {
    return NextResponse.json({ error: "Could not read uploaded payload." }, { status: 400 });
  }

  if (!rawContent || rawContent.trim().length === 0) {
    return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
  }

  let parsed;
  try {
    parsed = parseImportedContent(rawContent);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Invalid agent or skill file." }, { status: 422 });
  }

  const sb = createServiceClient();

  // Check user desk count limit (24 max)
  const { count } = await sb
    .from("desks")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  if ((count ?? 0) >= 24) {
    return NextResponse.json({ error: "You have reached the maximum of 24 desks." }, { status: 422 });
  }

  // Create custom desk
  const { data: newDesk, error: deskErr } = await sb
    .from("desks")
    .insert({
      user_id: user.id,
      kind: "custom",
      base_kind: DESK_KINDS.includes(parsed.baseKind) ? parsed.baseKind : "main",
      name: parsed.name.slice(0, 60),
      tagline: (parsed.tagline || "").slice(0, 140),
      position: 100 + (count ?? 0),
    })
    .select("id, name")
    .single();

  if (deskErr || !newDesk) {
    return dbError(deskErr || { message: "Failed to create imported desk." }, "import agent");
  }

  // If there are initial artifacts or items in the agent package, save them into desk_items
  if (parsed.type === "agent" && "playbooks" in parsed.content && Array.isArray(parsed.content.playbooks)) {
    const itemsToInsert = parsed.content.playbooks.slice(0, 5).map((pb) => ({
      user_id: user.id,
      desk_id: newDesk.id,
      type: "plan",
      title: `${pb.name} Playbook`,
      body: pb.instructions,
      status: "draft",
      source: "agent",
    }));

    if (itemsToInsert.length > 0) {
      await sb.from("desk_items").insert(itemsToInsert);
    }
  } else if (parsed.type === "skill" && "playbook" in parsed.content) {
    await sb.from("desk_items").insert({
      user_id: user.id,
      desk_id: newDesk.id,
      type: "plan",
      title: `${parsed.name} Playbook`,
      body: parsed.content.playbook,
      status: "draft",
      source: "manual",
    });
  }

  return NextResponse.json({
    ok: true,
    deskId: newDesk.id,
    name: newDesk.name,
    url: `/app/desks/${newDesk.id}`,
    message: `Successfully imported "${newDesk.name}" as an autonomous desk.`,
  });
}
