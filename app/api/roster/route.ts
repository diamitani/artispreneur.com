import { z } from "zod";
import { readBody, reply, requireRosterUser } from "@/lib/roster/api";
import { saveWorkspace } from "@/lib/roster/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ name: z.string().trim().min(1, "Give your roster a name.").max(80, "Keep the name under 80 characters.") }).strict();

/** Name (or rename) the signed-in manager's roster. */
export async function POST(req: Request) {
  const auth = await requireRosterUser();
  if ("error" in auth) return auth.error;
  const body = await readBody(req, Body);
  if ("error" in body) return body.error;
  return reply(await saveWorkspace(auth.sb, auth.user.id, body.data.name));
}
