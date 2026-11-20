import {createHash} from "node:crypto";
import {normalizeIsrc} from "@/lib/royalty-check/check";
export interface CsvTrack {row:number;title:string;isrc:string|null;duration_seconds:number|null;artist:string|null;status:"released"|"unreleased"|"draft"}
export interface ExistingTrack {id:string;title:string;isrc:string|null;duration_seconds:number|null}
const norm=(v:string)=>v.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
const header=(v:string)=>norm(v).replace(/[^a-z0-9]/g,"");
export function parseCsv(text:string):string[][] {
 if(text.length>500000)throw new Error("CSV exceeds 500 KB text limit.");
 const rows:string[][]=[];let row:string[]=[],field="",quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else if(!quoted&&field.trim())throw new Error("Quote inside an unquoted field.");else quoted=!quoted;}else if(c===","&&!quoted){row.push(field);field="";}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(v=>v.trim()))rows.push(row);row=[];field="";}else field+=c;
 if(rows.length>1001)throw new Error("Import at most 1,000 data rows.");}
 if(quoted)throw new Error("Unclosed quoted CSV field.");row.push(field);if(row.some(v=>v.trim()))rows.push(row);return rows;
}
function duration(raw:string):number|null {
 if(!raw.trim())return null;
 const parts=raw.trim().split(":");if(parts.length>3||parts.some(p=>!/^\d+(\.\d+)?$/.test(p)))throw new Error("Duration must be seconds or mm:ss / hh:mm:ss.");
 if(parts.length>1&&parts.slice(1).some(p=>Number(p)>=60))throw new Error("Minutes/seconds components must be below 60.");
 const n=parts.reduce((a,p)=>a*60+Number(p),0);if(n<=0||n>86400)throw new Error("Duration must be between 0 and 86,400 seconds.");return Math.round(n);
}
export function readTrackCsv(text:string){
 const rows=parseCsv(text.replace(/^\uFEFF/,""));if(rows.length<2)throw new Error("Include a header row and at least one track.");if(rows.length>1001)throw new Error("Import at most 1,000 data rows.");
 const heads=rows[0].map(header);if(new Set(heads).size!==heads.length)throw new Error("Duplicate CSV column names.");
 const ix=(names:string[])=>heads.findIndex(h=>names.includes(h));
 const ti=ix(["title","tracktitle","songtitle","trackname","song"]),ii=ix(["isrc","isrccode"]),di=ix(["duration","durationseconds","tracklength","length"]),ai=ix(["artist","artistname","primaryartist"]),si=ix(["status","releasestatus"]);
 if(ti<0)throw new Error("Missing title column. Supported: title, track_title, song_title, track_name.");
 const tracks:CsvTrack[]=[],errors:{row:number;error:string}[]=[];
 rows.slice(1).forEach((r,i)=>{try{
 if(r.length!==heads.length)throw new Error("Column count does not match the header.");
 const title=(r[ti]??"").trim();if(!title||title.length>200)throw new Error("Track title is required, at most 200 characters.");
 const rawIsrc=ii<0?"":r[ii].trim();const isrc=rawIsrc?normalizeIsrc(rawIsrc):null;if(rawIsrc&&!isrc)throw new Error("Invalid ISRC. Use a 12-character recording code.");
 const seconds=di<0?null:duration(r[di]);if(!isrc&&seconds===null)throw new Error("Supply a valid ISRC or a duration for safe matching.");
 const artist=ai<0?null:r[ai].trim()||null;if(artist&&artist.length>200)throw new Error("Artist name is too long.");
 const rawStatus=si<0?"draft":r[si].trim().toLowerCase()||"draft";if(!["draft","released","unreleased"].includes(rawStatus))throw new Error("Status must be draft, released or unreleased.");
 tracks.push({row:i+2,title,isrc:isrc||null,duration_seconds:seconds,artist,status:rawStatus as CsvTrack["status"]});
 }catch(e){errors.push({row:i+2,error:e instanceof Error?e.message:"Invalid row"});}});
 return {tracks,errors};
}
export function csvTrackKey(t:Pick<CsvTrack,"title"|"isrc"|"duration_seconds"|"artist">){return t.isrc?`isrc:${t.isrc}`:`title-duration:${norm(t.title)}:${t.duration_seconds}:${norm(t.artist??"")}`;}
export function planCsvImport(text:string,existing:ExistingTrack[]){
 const parsed=readTrackCsv(text),seen=new Set<string>();
 const rows=parsed.tracks.map(t=>{
 const key=csvTrackKey(t);if(seen.has(key))return {...t,decision:"duplicate_in_csv" as const,matchedId:null,reason:"Same recording key already appears in this file."};seen.add(key);
 let matches:ExistingTrack[]=[];let reason="No existing match. Create a canonical track; preserve source values as self-reported.";
 if(t.isrc){matches=existing.filter(e=>normalizeIsrc(e.isrc??"")===t.isrc);if(matches.length)reason="ISRC matches an existing recording. Existing record is preserved.";}
 if(!matches.length&&t.duration_seconds!==null){matches=existing.filter(e=>norm(e.title)===norm(t.title)&&e.duration_seconds!==null&&Math.abs(e.duration_seconds-t.duration_seconds!)<=1);if(matches.length&&t.isrc&&matches.some(e=>e.isrc&&normalizeIsrc(e.isrc)!==t.isrc))return {...t,decision:"needs_review" as const,matchedId:null,reason:"Title/duration match but ISRCs disagree. Nothing will be overwritten."};if(matches.length)reason="Title and duration match an existing recording. Existing record is preserved.";}
 return {...t,decision:matches.length>1?"needs_review" as const:matches.length===1?"matched" as const:"create" as const,matchedId:matches.length===1?matches[0].id:null,reason:matches.length>1?"Multiple existing recordings match; resolve in Catana first.":reason};
 });
 const digest=createHash("sha256").update(JSON.stringify({text,existing})).digest("hex");
 return {rows,errors:parsed.errors,digest,counts:{create:rows.filter(r=>r.decision==="create").length,matched:rows.filter(r=>r.decision==="matched").length,duplicates:rows.filter(r=>r.decision==="duplicate_in_csv").length,needsReview:rows.filter(r=>r.decision==="needs_review").length,errors:parsed.errors.length}};
}
export function csvCanonicalId(userId:string,workspaceId:string,key:string){const h=createHash("sha256").update(JSON.stringify(["csv-catana-v1",userId,workspaceId,key])).digest("hex");return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;}
