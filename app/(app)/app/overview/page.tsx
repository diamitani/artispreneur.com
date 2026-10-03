import { redirect } from "next/navigation";

/**
 * IA v2: the old "Workspace" overview is now Home (/app/home), which shows
 * the same account-backed stats plus next actions. Kept as a redirect so
 * bookmarks and old links still work.
 */
export default function OverviewPage() {
  redirect("/app/home");
}
