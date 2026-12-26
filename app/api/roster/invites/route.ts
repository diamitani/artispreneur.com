import { z } from "zod";
import { readBody, reply, requireRosterUser } from "@/lib/roster/api";
import { createInvite } from "@/lib/roster/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  name: z.string().trim().min(1, "Enter the artist's name.").max(120, "Keep the name under 120 characters."),
  email: z.string().trim().email("Enter the artist's email address.").max(254),
}).strict();

/** Make an invite link. Nothing is emailed: the manager sends the link. */
export async function POST(req: Request) {
  const auth = await requireRosterUser();
  if ("error" in auth) return auth.error;
  const body = await readBody(req, Body);
  if ("error" in body) return body.error;
  return reply(await createInvite(auth.sb, auth.user, body.data), 201);
}
