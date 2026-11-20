/** Apply only to dark music subpages, never white-revamp landing/pricing/services/solutions or signed-in app. */
export const MUSIC_MARKETING_ROOTS = ["/agents", "/catalog", "/contracts", "/split-sheets", "/artist-shop", "/marketplace", "/directory", "/academy", "/label-os", "/playbuild"];
export function hasMusicMarketingTheme(pathname:string){
 return MUSIC_MARKETING_ROOTS.some(root => pathname === root || pathname.startsWith(root + "/"));
}
