import type { EpkDensity } from "../../creative/direction";
/**
 * Dynamic spacing layer, applied after the frame. Screen only: the PDF keeps
 * its fixed Letter page budget. Mobile caps the air so a phone never shows a
 * long empty stretch (the taste audit flags blank gaps over 360px).
 */
const COMPACT = `@media screen{:root{--s7:36px;--s8:52px;--gutter:24px}.section--tight{padding-top:32px}.bio{gap:40px}.cards,.quotes{gap:14px}.stats,.tiles,.gallery,.credits,.rider{gap:10px}.btn-row{margin-top:20px}}`;
const AIRY = `@media screen{:root{--s7:68px;--s8:112px;--wrap:1080px}.section--tight{padding-top:72px}.bio{gap:80px}.cards,.quotes{gap:32px}.stats,.tiles,.gallery,.credits,.rider{gap:20px}.bio p{line-height:1.75}.btn-row{margin-top:36px}}@media screen and (max-width:820px){:root{--s7:44px;--s8:64px}.section--tight{padding-top:40px}.bio{gap:32px}.cards,.quotes{gap:20px}}`;
export function densityStyles(density: EpkDensity): string {
  return density === "compact" ? COMPACT : density === "airy" ? AIRY : "";
}
