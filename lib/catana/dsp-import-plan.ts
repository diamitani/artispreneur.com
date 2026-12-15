import {identifyDspPlatform} from './dsp-platform';
import type {ExtractedDspMetadata} from './dsp-extractor';

/** One track's identity from a streaming link. A single-track preview or one row of an album/profile crawl. */
export type DspLinkSource = Pick<ExtractedDspMetadata,'platform'|'url'|'title'|'artist'|'coverArtUrl'|'durationSeconds'|'platformTrackId'> & {
 isrc?:string;explicit?:boolean;albumTitle?:string;albumId?:string;upc?:string;label?:string;releaseDate?:string;trackNumber?:number;discNumber?:number;genre?:string;
};

export function canonicalDspUrl(raw:string):string|null {
 try{const u=new URL(raw),p=identifyDspPlatform(raw);if(p==='other'||u.port&&u.port!=='443')return null;
 if(p==='youtube'){const parts=u.pathname.split('/').filter(Boolean);const id=u.hostname==='youtu.be'?parts[0]:u.searchParams.get('v')??(['shorts','embed','live'].includes(parts[0])?parts[1]:null);return id&&/^[\w-]{11}$/.test(id)?`https://www.youtube.com/watch?v=${id}`:null;}
 if(p==='spotify'){const m=/^\/(?:intl-[a-z]+\/)?track\/([a-zA-Z0-9]{22})\/?$/.exec(u.pathname);return m?`https://open.spotify.com/track/${m[1]}`:null;}
 if(p==='apple_music'&&u.hostname==='music.apple.com'){
  // A song is /cc/song/[name/]ID or /cc/album/name/ALBUMID?i=SONGID. Albums and artists are collections, not tracks.
  const parts=u.pathname.split('/').filter(Boolean);const cc=/^[a-z]{2}$/i.test(parts[0]??'')?parts[0].toLowerCase():'us';const rest=/^[a-z]{2}$/i.test(parts[0]??'')?parts.slice(1):parts;
  const song=u.searchParams.get('i')??(rest[0]==='song'?rest[rest.length-1]:null);
  return song&&/^\d{3,15}$/.test(song)?`https://music.apple.com/${cc}/song/${song}`:null;
 }
 if(u.pathname==='/'||/\/(?:sets|albums|playlists|search)(?:\/|$)/i.test(u.pathname))return null;
 u.search='';u.hash='';u.pathname=u.pathname.replace(/\/$/,'');return u.href;
 }catch{return null;}
}

export interface DspExisting {id:string;title:string;isrc?:string|null;duration_seconds?:number|null;dsp_links?:Record<string,string>|null;metadata?:any;cover_art_url?:string|null;release_date?:string|null;primary_genre?:string|null}
const titleKey=(s:string)=>s.normalize('NFKC').toLowerCase().replace(new RegExp('[^\\p{L}\\p{N}]+','gu'),' ').trim();

export function planDspImport(source:DspLinkSource,rows:DspExisting[]){
 const url=canonicalDspUrl(source.url);if(!url)throw new Error('Use one public track or video URL, not an artist, album, channel or playlist.');
 const isrc=source.isrc?.toUpperCase();
 const exact=rows.filter(r=>Object.values(r.dsp_links??{}).some(v=>canonicalDspUrl(v)===url)||r.metadata?.source?.url===url||
  (source.platformTrackId&&(r.metadata?.platform_ids?.[source.platform]===source.platformTrackId||r.metadata?.platform===source.platform&&r.metadata?.source?.platformTrackId===source.platformTrackId))||
  (isrc&&r.isrc&&r.isrc.replace(/-/g,'').toUpperCase()===isrc));
 const named=rows.filter(r=>titleKey(r.title)===titleKey(source.title));
 const timed=source.durationSeconds?named.filter(r=>r.duration_seconds!=null&&Math.abs(r.duration_seconds-source.durationSeconds!)<=1):[];
 const matches=exact.length?exact:timed;
 const decision:'matched'|'needs_review'|'create'=matches.length===1?'matched':matches.length>1||named.length>0?'needs_review':'create';
 return {decision,matchedId:matches.length===1?matches[0].id:null,possibleMatches:(matches.length?matches:named).map(r=>({id:r.id,title:r.title,duration_seconds:r.duration_seconds??null})),reason:matches.length===1?(exact.length?'Already in your catalog. Confirming adds this link and fills empty fields only.':'Same title and length as a track in your catalog. Confirming adds this link and fills empty fields only.'):matches.length>1?'Multiple records match. Resolve duplicates before importing.':named.length?'Same title exists but the length does not match, so it may be a different version. Edit the existing track or use CSV with ISRC.':'Not in your catalog yet. Confirming creates one metadata record (no audio).'};
}

const PLATFORM_LABEL:Record<string,string>={spotify:'Spotify',youtube:'YouTube',soundcloud:'SoundCloud',apple_music:'Apple Music',bandcamp:'Bandcamp',other:'link'};
const fullDate=(d?:string)=>d&&/^\d{4}-\d{2}-\d{2}$/.test(d)?d:undefined;

/**
 * What confirming a matched link changes on the existing track.
 * Adds the link and platform id, and fills fields that are EMPTY. Never touches title,
 * genre, status, rights or anything the artist already set. Null when nothing is new.
 */
export function buildLinkMerge(existing:DspExisting,source:DspLinkSource,now=new Date().toISOString()):{patch:Record<string,unknown>;added:string[]}|null{
 const url=canonicalDspUrl(source.url)??source.url;const links={...(existing.dsp_links??{})};const meta={...(existing.metadata??{})};
 const patch:Record<string,unknown>={};const added:string[]=[];const label=PLATFORM_LABEL[source.platform]??source.platform;
 if(!links[source.platform]){links[source.platform]=url;patch.dsp_links=links;added.push(`${label} link`);}
 const ids={...(meta.platform_ids??{})};if(source.platformTrackId&&!ids[source.platform]){ids[source.platform]=source.platformTrackId;meta.platform_ids=ids;}
 const filled:Record<string,string>={};
 if(!existing.cover_art_url&&source.coverArtUrl){patch.cover_art_url=source.coverArtUrl;added.push('cover art');filled.cover_art_url=source.platform;}
 if(existing.duration_seconds==null&&source.durationSeconds){patch.duration_seconds=source.durationSeconds;added.push('length');filled.duration_seconds=source.platform;}
 if(!existing.isrc&&source.isrc){patch.isrc=source.isrc;added.push('ISRC');filled.isrc=source.platform;}
 const rd=fullDate(source.releaseDate);if(!existing.release_date&&rd){patch.release_date=rd;added.push('release date');filled.release_date=source.platform;}
 const dsp={...(meta.dsp_sources??{})};const before=JSON.stringify(dsp[source.platform]??null);
 dsp[source.platform]={...(dsp[source.platform]??{}),url,...(source.platformTrackId?{platformTrackId:source.platformTrackId}:{}),...(source.albumTitle?{album:source.albumTitle}:{}),...(source.upc?{upc:source.upc}:{}),...(source.label?{label:source.label}:{}),...(source.genre?{genre:source.genre}:{}),...(source.explicit!=null?{explicit:source.explicit}:{})};
 const sourceChanged=JSON.stringify({...dsp[source.platform]})!==before;
 if(!added.length&&!sourceChanged&&JSON.stringify(ids)===JSON.stringify(existing.metadata?.platform_ids??{}))return null;
 dsp[source.platform].linkedAt=now;meta.dsp_sources=dsp;
 if(Object.keys(filled).length){const ex={...(meta.extraction??{})};ex.sources={...(ex.sources??{}),...Object.fromEntries(Object.entries(filled).map(([k,p])=>[k,`${p}-link`]))};meta.extraction=ex;}
 patch.metadata=meta;
 return {patch,added:added.length?added:['platform details']};
}

/** A new metadata-only catalog row from a reviewed link. No audio, rights unverified. */
export function buildDspTrackRow(args:{id:string;userId:string;workspaceId:string;status:string;source:DspLinkSource;kind:'reviewed-dsp-link-v1'|'reviewed-dsp-collection-v1';collection?:{url:string;title:string;kind:string}|null;now?:string}){
 const {source}=args;const url=canonicalDspUrl(source.url)??source.url;const now=args.now??new Date().toISOString();
 const filled:Record<string,string>={title:`${source.platform}-link`};if(source.durationSeconds)filled.duration_seconds=`${source.platform}-link`;if(source.isrc)filled.isrc=`${source.platform}-link`;if(source.genre)filled.primary_genre=`${source.platform}-link`;
 return {id:args.id,user_id:args.userId,title:source.title,status:args.status,isrc:source.isrc??null,duration_seconds:source.durationSeconds??null,primary_genre:source.genre??null,release_date:fullDate(source.releaseDate)??null,audio_file_url:null,sync_ready:false,cover_art_url:source.coverArtUrl??null,dsp_links:{[source.platform]:url},
  metadata:{artist:source.artist||null,platform:source.platform,platform_ids:source.platformTrackId?{[source.platform]:source.platformTrackId}:{},
   ...(source.albumTitle?{album:source.albumTitle}:{}),...(source.trackNumber?{track_number:source.trackNumber}:{}),...(source.discNumber?{disc_number:source.discNumber}:{}),...(source.explicit!=null?{explicit:source.explicit}:{}),
   dsp_sources:{[source.platform]:{url,...(source.platformTrackId?{platformTrackId:source.platformTrackId}:{}),...(source.albumTitle?{album:source.albumTitle}:{}),...(source.upc?{upc:source.upc}:{}),...(source.label?{label:source.label}:{}),...(source.genre?{genre:source.genre}:{}),linkedAt:now}},
   extraction:{sources:filled},
   source:{kind:args.kind,url,platformTrackId:source.platformTrackId??null,workspaceId:args.workspaceId,importedAt:now,verification:'artist-reviewed-source',...(args.collection?{collection:args.collection}:{})},
   rights:{status:'unverified',aiDisclosure:'unknown'}}};
}
