import { newsSitemapEntries, xmlResponse } from "@/lib/seo/sitemaps";
export function GET() { return xmlResponse(newsSitemapEntries()); }
