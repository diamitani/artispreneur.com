import { directorySitemapEntries, xmlResponse } from "@/lib/seo/sitemaps";
export function GET() { return xmlResponse(directorySitemapEntries()); }
