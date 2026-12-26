import { NextResponse } from "next/server";
import { z } from "zod";
import { isId, readBody, reply, requireRosterUser, scopesSchema } from "@/lib/roster/api";
import { changeScopes, endMembership } from "@/lib/roster/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ scopes: scopesSchema }).strict();
const missing = () => NextResponse.json({ error: "That roster wasn't found." }, { status: 404 });

/** The artist changes what they share. Managers can't call this for them. */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRosterUser();
  if ("error" in auth) return auth.error;
  if (!isId(params.id)) return missing();
  const body = await readBody(req, Body);
  if ("error" in body) return body.error;
  return reply(await changeScopes(auth.sb, auth.user.id, params.id, body.data.scopes));
}

/** The artist leaves, or the manager removes them. */
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireRosterUser();
  if ("error" in auth) return auth.error;
  if (!isId(params.id)) return missing();
  return reply(await endMembership(auth.sb, auth.user.id, params.id));
}
