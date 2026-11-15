/** Apply only to public product marketing pages, never the signed-in app. */
export const MUSIC_MARKETING_ROOTS = ["/", "/agents", "/catalog", "/contracts", "/split-sheets", "/services", "/artist-shop", "/marketplace", "/directory", "/academy", "/label-os", "/for-managers", "/playbuild", "/pricing"];
export function hasMusicMarketingTheme(pathname:string){
 return MUSIC_MARKETING_ROOTS.some(root => root === "/" ? pathname === "/" : pathname === root || pathname.startsWith(root + "/"));
}
