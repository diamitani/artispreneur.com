import { NextResponse } from "next/server";
import { isId, reply, requireRosterUser } from "@/lib/roster/api";
import { cancelInvite } from "@/lib/roster/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Cancel a pending invite. Its link stops working at once. */
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRosterUser();
  if ("error" in auth) return auth.error;
  if (!isId(params.id)) return NextResponse.json({ error: "That invite wasn't found." }, { status: 404 });
  return reply(await cancelInvite(auth.sb, auth.user.id, params.id));
}
