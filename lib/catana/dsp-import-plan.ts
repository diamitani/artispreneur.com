import {identifyDspPlatform} from './dsp-platform';
import type {ExtractedDspMetadata} from './dsp-extractor';
export function canonicalDspUrl(raw:string):string|null {
 try{const u=new URL(raw),p=identifyDspPlatform(raw);if(p==='other'||u.port&&u.port!=='443')return null;
 if(p==='youtube'){const parts=u.pathname.split('/').filter(Boolean);const id=u.hostname==='youtu.be'?parts[0]:u.searchParams.get('v')??(['shorts','embed','live'].includes(parts[0])?parts[1]:null);return id&&/^[\w-]{11}$/.test(id)?`https://www.youtube.com/watch?v=${id}`:null;}
 if(p==='spotify'){const m=/^\/(?:intl-[a-z]+\/)?track\/([a-zA-Z0-9]{22})\/?$/.exec(u.pathname);return m?`https://open.spotify.com/track/${m[1]}`:null;}
 if(u.pathname==='/'||/\/(?:sets|albums|playlists|search)(?:\/|$)/i.test(u.pathname))return null;
 u.search='';u.hash='';u.pathname=u.pathname.replace(/\/$/,'');return u.href;
 }catch{return null;}
}
export interface DspExisting {id:string;title:string;isrc?:string|null;duration_seconds?:number|null;dsp_links?:Record<string,string>|null;metadata?:any}
const titleKey=(s:string)=>s.normalize('NFKC').toLowerCase().replace(new RegExp('[^\\p{L}\\p{N}]+','gu'),' ').trim();
export function planDspImport(source:ExtractedDspMetadata,rows:DspExisting[]){
 const url=canonicalDspUrl(source.url);if(!url)throw new Error('Use one public track or video URL, not an artist, album, channel or playlist.');
 const exact=rows.filter(r=>Object.values(r.dsp_links??{}).some(v=>canonicalDspUrl(v)===url)||r.metadata?.source?.url===url||(source.platformTrackId&&r.metadata?.platform===source.platform&&r.metadata?.source?.platformTrackId===source.platformTrackId));
 const named=rows.filter(r=>titleKey(r.title)===titleKey(source.title));
 const timed=source.durationSeconds?named.filter(r=>r.duration_seconds!=null&&Math.abs(r.duration_seconds-source.durationSeconds!)<=1):[];
 const matches=exact.length?exact:timed;
 const decision=matches.length===1?'matched':matches.length>1||named.length>0?'needs_review':'create';
 return {decision,matchedId:matches.length===1?matches[0].id:null,possibleMatches:(matches.length?matches:named).map(r=>({id:r.id,title:r.title,duration_seconds:r.duration_seconds??null})),reason:matches.length===1?(exact.length?'Existing source link matches. Existing track and rights remain unchanged.':'Title and measured source duration match. Existing track remains unchanged.'):matches.length>1?'Multiple records match. Resolve duplicates before importing.':named.length?'Same title exists but source lacks enough evidence to match safely. Use CSV with ISRC/duration or edit the existing track.':'No existing source link or title collision. Review before creating one unverified metadata record.'};
}
