export const runtime = "nodejs";

/**
 * OpenAI plugin domain-verification challenge.
 *
 * The OpenAI plugin portal shows a token during MCP connection setup and then
 * fetches https://www.artispreneur.com/.well-known/openai-apps-challenge,
 * expecting the exact token back as plain text (not JSON).
 *
 * Set OPENAI_APPS_CHALLENGE_TOKEN in the Vercel project environment and
 * redeploy when the portal shows the token. Returns 404 until configured so
 * the route never serves a stale or guessed value.
 */
export async function GET() {
  const token = process.env.OPENAI_APPS_CHALLENGE_TOKEN;
  if (!token) {
    return new Response("Not configured", { status: 404 });
  }
  return new Response(token, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
