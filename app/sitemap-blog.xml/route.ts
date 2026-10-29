import { blogSitemapEntries, xmlResponse } from "@/lib/seo/sitemaps";
export function GET() { return xmlResponse(blogSitemapEntries()); }
