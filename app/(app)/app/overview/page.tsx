import { redirect } from "next/navigation";

/**
 * IA v4: Overview is served at /app/home (the post-sign-in landing page,
 * see lib/auth/safe-next.ts DEFAULT_NEXT), which shows account-backed stats
 * plus next actions. Kept as a redirect so bookmarks and old links work.
 */
export default function OverviewPage() {
  redirect("/app/home");
}
