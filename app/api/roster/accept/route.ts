import { z } from "zod";
import { readBody, reply, requireRosterUser, scopesSchema } from "@/lib/roster/api";
import { acceptInvite } from "@/lib/roster/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ token: z.string().min(1).max(100), scopes: scopesSchema }).strict();

/** The invited artist accepts, with the things they chose to share. */
export async function POST(req: Request) {
  const auth = await requireRosterUser();
  if ("error" in auth) return auth.error;
  const body = await readBody(req, Body);
  if ("error" in body) return body.error;
  return reply(await acceptInvite(auth.sb, auth.user, body.data.token, body.data.scopes));
}
