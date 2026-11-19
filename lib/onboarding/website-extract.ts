import {parse} from "parse5";
interface Node {nodeName:string;tagName?:string;value?:string;attrs?:{name:string;value:string}[];childNodes?:Node[];parentNode?:Node}
export interface Candidate {value:string;sourceUrl:string;evidence:string;kind:string}
export interface WebsiteExtraction {url:string;title:string;bio:Candidate[];pressQuotes:Candidate[];bookingEmails:Candidate[];tourDates:Candidate[];merchLinks:Candidate[];colors:Candidate[];images:Candidate[];socialLinks:Candidate[];followLinks:string[]}
const hidden=new Set(["script","style","noscript","template","svg"]);
const attr=(n:Node,k:string)=>n.attrs?.find(a=>a.name===k)?.value??"";
function text(n:Node):string {if(hidden.has(n.tagName??""))return "";return n.nodeName==="#text"?n.value??"":(n.childNodes??[]).map(text).join(" ").replace(/\s+/g," ").trim();}
function all(n:Node,filter:(n:Node)=>boolean):Node[]{return [...(filter(n)?[n]:[]),...(n.childNodes??[]).flatMap(c=>all(c,filter))];}
export function publicUrl(raw:string,base?:string):string|null {try{const u=new URL(raw,base);if(u.protocol!=="https:"||u.username||u.password||u.port&&u.port!=="443")return null;u.hash="";if(u.href.length>2000)return null;return u.href;}catch{return null;}}
const socialHost=(host:string)=>["instagram.com","tiktok.com","youtube.com","youtu.be","x.com","twitter.com","facebook.com","soundcloud.com","open.spotify.com","bandcamp.com"].some(h=>host===h||host.endsWith(`.${h}`));
const dedupe=(rows:Candidate[],max=12)=>rows.filter((r,i,a)=>a.findIndex(x=>x.value===r.value&&x.sourceUrl===r.sourceUrl)===i).slice(0,max);
export function publicSocialUrl(raw:string):string|null {
 const url=publicUrl(raw);if(!url)return null;const u=new URL(url);if(!socialHost(u.hostname)||u.pathname==="/"||u.search)return null;
 const host=u.hostname.replace(/^www\./,""),parts=u.pathname.split("/").filter(Boolean);
 if((u.hostname.endsWith(".x.com")||u.hostname.endsWith(".twitter.com"))&&!u.hostname.startsWith("www."))return null;
 if(["x.com","twitter.com","instagram.com"].includes(host)&&(parts.length!==1||["i","compose","explore","home","login","signup","accounts","p","reel","reels","stories","direct","search","intent","settings","tos","privacy","about","help","support","rules","jobs"].includes(parts[0].toLowerCase())))return null;
 if(/(?:^|\/)(?:login|signup|accounts|intent|share|search|settings|oauth|authorize)(?:\/|$)/i.test(u.pathname))return null;
 return url;
}
export function extractWebsite(html:string,url:string):WebsiteExtraction {
 const root=parse(html) as unknown as Node;const nodes=all(root,()=>true);const anchors=nodes.filter(n=>n.tagName==="a");
 const out:WebsiteExtraction={url,title:text(nodes.find(n=>n.tagName==="title")??root).slice(0,200),bio:[],pressQuotes:[],bookingEmails:[],tourDates:[],merchLinks:[],colors:[],images:[],socialLinks:[],followLinks:[]};
 const add=(key:keyof Pick<WebsiteExtraction,"bio"|"pressQuotes"|"bookingEmails"|"tourDates"|"merchLinks"|"colors"|"images"|"socialLinks">,value:string,evidence:string,kind:string)=>{if(value.trim())out[key].push({value:value.trim().slice(0,1600),sourceUrl:url,evidence:evidence.slice(0,500),kind});};
 for(const n of nodes){
 if(n.tagName==="meta"){
 const name=(attr(n,"name")||attr(n,"property")).toLowerCase(),value=attr(n,"content");
 if(["description","og:description"].includes(name)&&value.length>30)add("bio",value,`Page ${name} metadata`,"metadata excerpt, not a verified biography");
 if(name==="theme-color"&&/^#[0-9a-f]{3,8}$/i.test(value))add("colors",value,"Page theme-color metadata","theme color candidate");
 if(name==="og:image"){const image=publicUrl(value,url);if(image)add("images",image,"Page og:image metadata","source image link; usage rights unverified");}
 }
 if(n.tagName==="p"&&/\/about|\/bio(?:graphy)?/i.test(new URL(url).pathname)){const value=text(n);if(value.length>=80&&value.length<=1600)add("bio",value,"Paragraph on the selected about/bio page","source excerpt, artist review required");}
 if(n.tagName==="blockquote"){const value=text(n),citation=attr(n,"cite")||text((n.childNodes??[]).find(c=>c.tagName==="cite")??{nodeName:""});if(value.length>=20&&value.length<=1000)add("pressQuotes",value,citation?`Source-provided attribution: ${citation}`:"No attribution detected; do not use as a press endorsement without checking","quote candidate; attribution unverified");}
 if(n.tagName==="script"&&attr(n,"type").toLowerCase()==="application/ld+json"){
 try{const raw=(n.childNodes??[]).map(c=>c.value??"").join("");if(raw.length>100000)continue;const objects:Record<string,unknown>[]=[];const walk=(v:unknown,depth=0):void=>{if(depth>6||objects.length>150)return;if(Array.isArray(v)){v.forEach(x=>walk(x,depth+1));}else if(v&&typeof v==="object"){objects.push(v as Record<string,unknown>);Object.values(v).forEach(x=>{if(typeof x==="object")walk(x,depth+1);});}};walk(JSON.parse(raw));
 for(const o of objects){const types=Array.isArray(o["@type"])?o["@type"]:[o["@type"]];if(types.some(t=>["MusicEvent","Event","Festival"].includes(String(t)))&&typeof o.startDate==="string"&&/^\d{4}-\d{2}-\d{2}/.test(o.startDate)){const location=o.location&&typeof o.location==="object"?String((o.location as any).name??""):typeof o.location==="string"?o.location:"";add("tourDates",`${String(o.name??"Event")} | ${o.startDate}${location?` | ${location}`:""}`,"Source page JSON-LD event; ticket availability and artist participation unverified","structured event candidate");}}
 }catch{/* Invalid structured data is ignored, never repaired by guessing. */}
 }
 }
 for(const a of anchors){const href=attr(a,"href"),label=text(a),context=text(a.parentNode??a).slice(0,500);
 if(href.toLowerCase().startsWith("mailto:")){const email=href.slice(7).split("?")[0];if(/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)&&/book(?:ing|ings)?|agent|management/i.test(`${email} ${context}`))add("bookingEmails",email,context,"booking/management email candidate, not verified ownership");continue;}
 const target=publicUrl(href,url);if(!target)continue;const u=new URL(target);
 if(publicSocialUrl(target))add("socialLinks",target,label||"Linked from selected website","linked account; ownership and verification badge unverified");
 if(/\bmerch(?:andise)?\b|\bshop\b|\bstore\b/i.test(`${label} ${u.pathname}`))add("merchLinks",target,label||u.pathname,"merch/store link candidate; no purchase or endorsement");
 if(u.origin===new URL(url).origin&&!u.search&&/\babout\b|\bbio\b|\bcontact\b|\bpress\b|\btour\b|\bshows\b/i.test(`${label} ${u.pathname}`)&&target!==url)out.followLinks.push(target);
 }
 // Inline colors are source values only, not a claim about a designer's brand palette.
 const styles=nodes.filter(n=>n.tagName==="style").map(n=>(n.childNodes??[]).map(c=>c.value??"").join("")).join("\n")+nodes.map(n=>attr(n,"style")).join("\n");
 const counts=new Map<string,number>();for(const m of Array.from(styles.matchAll(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi))){const c=m[0].toUpperCase();counts.set(c,(counts.get(c)??0)+1);}
 for(const [c,count] of Array.from(counts).sort((a,b)=>b[1]-a[1]).slice(0,6))add("colors",c,`Found ${count} time(s) in source inline CSS; external CSS was not fetched`,"CSS color candidate, not confirmed brand palette");
 for(const key of ["bio","pressQuotes","bookingEmails","tourDates","merchLinks","colors","images","socialLinks"] as const)out[key]=dedupe(out[key],key==="bio"?5:12);
 out.followLinks=Array.from(new Set(out.followLinks)).slice(0,3);return out;
}
export function parseDdgDiscovery(html:string){const root=parse(html) as unknown as Node;return all(root,n=>n.tagName==="a"&&attr(n,"class").split(/\s+/).includes("result__a")).flatMap(n=>{try{let raw=attr(n,"href");const u=new URL(raw,"https://duckduckgo.com");raw=u.searchParams.get("uddg")??u.href;const url=publicUrl(raw);return url?[{title:text(n).slice(0,200),url}]:[];}catch{return [];}}).slice(0,6);}
export function mergeWebsite(pages:WebsiteExtraction[]){const first=pages[0];const fields={} as Record<"bio"|"pressQuotes"|"bookingEmails"|"tourDates"|"merchLinks"|"colors"|"images"|"socialLinks",Candidate[]>;for(const k of ["bio","pressQuotes","bookingEmails","tourDates","merchLinks","colors","images","socialLinks"] as const)fields[k]=dedupe(pages.flatMap(p=>p[k]),k==="bio"?8:16);return {title:first.title,url:first.url,pages:pages.map(p=>({url:p.url,title:p.title})),fields};}
