import { coursesSitemapEntries, xmlResponse } from "@/lib/seo/sitemaps";
export function GET() { return xmlResponse(coursesSitemapEntries()); }
