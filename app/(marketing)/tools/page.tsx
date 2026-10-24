import { redirect } from "next/navigation";

/**
 * /tools is the name artists use for the Artist Shop catalog (Patrick,
 * 2026-10-23: "marketplace of skills but call them tools"). The catalog index
 * and every tool product page live under /services — one canonical home, so
 * this route simply forwards there.
 */
export default function ToolsPage() {
  redirect("/services");
}
