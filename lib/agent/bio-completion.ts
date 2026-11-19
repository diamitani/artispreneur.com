import {z} from 'zod';
import {countBioWords} from './bio-lengths';

export const bioFactsSchema=z.object({
 artistName:z.string().min(1).max(100),
 roles:z.string().max(120).describe("Artist roles copied literally, not inferred; e.g. songwriter and producer").optional(),
 city:z.string().max(100).optional(),
 genre:z.string().max(120).optional(),
 startedYear:z.string().regex(/^\d{4}$/).optional(),
 releaseTitle:z.string().max(120).optional(),
 releaseDetails:z.string().max(160).optional().describe("Exact additional release detail supplied by the artist, e.g. with four tracks."),
 releaseYear:z.string().regex(/^\d{4}$/).optional(),
 releaseDescription:z.string().max(160).optional().describe('Exact phrase from the artist, such as first independent EP. No inferred debut status.'),
 story:z.string().max(240).optional().describe('Exact artist-supplied story or through-line phrase, not new copy.'),
});
export type BioFacts=z.infer<typeof bioFactsSchema>;
const norm=(s:string)=>s.toLocaleLowerCase().replace(/\s+/g,' ').trim();

/** Reject fields that cannot be traced literally to an authenticated user turn.
 * This is a copy-source boundary, not external verification of artist claims. */
export function buildSourceBoundBio(facts:BioFacts, userSource:string){
 const missing=Object.entries(facts).filter(([,v])=>v&&!norm(userSource).includes(norm(v))).map(([k])=>k);
 if(missing.length)return {error:`These fields are not present in the artist's supplied text: ${missing.join(', ')}. Omit unsupported fields or ask for confirmation.`,content:null};
 const name=facts.artistName;
 const intro=`${name}${facts.roles?` is a ${facts.roles}`:''}${facts.city?` based in ${facts.city}`:''}${facts.genre?`, making ${facts.genre}`:''}.`;
 const origin=facts.startedYear?`${name} began composing in ${facts.startedYear}.`:'';
 const release=facts.releaseTitle?`${facts.releaseDescription?`The ${facts.releaseDescription}`:'The release'} "${facts.releaseTitle}"${facts.releaseYear?` was released in ${facts.releaseYear}`:''}.`:'';
 const details=facts.releaseDetails?`Release detail: ${facts.releaseDetails}.`:'';
 const story=facts.story?`The artist describes the through-line as "${facts.story}".`:'';
 const taglineCandidate=[name,facts.genre?`makes ${facts.genre}`:'',facts.city?`in ${facts.city}`:''].filter(Boolean).join(' ')+'.';
 const tagline=countBioWords(taglineCandidate)<=15?taglineCandidate:`${name}.`;
 const base=[intro,origin,release,details].filter(Boolean).join(' ');
 const variants=[{label:'Tagline',target:15,text:tagline},{label:'Short bio',target:50,text:base},{label:'Spotify bio',target:150,text:[base,story].filter(Boolean).join(' ')},{label:'Press bio',target:400,text:[intro,origin,release,details,story].filter(Boolean).join('\n\n')}];
 const content=`# ${name} | Artist bios\n\nSource-bound factual drafts. These use only artist-supplied details, not independently verified claims. Longer targets are not padded with invented biography.\n\n`+variants.map(v=>{
 const count=countBioWords(v.text);return `## ${v.label} | ${count} words${count<v.target?' | shorter factual draft':''}\n\n${v.text}`;
 }).join('\n\n')+'\n\n## To expand\nWhat real experience, influence or recording detail should the longer bios include?';
 return {error:null,content,title:`${name} | Artist bios`};
}

export function isBioCompletionRequest(text:string){return (/\b(create-an-artist-bio|artist bio|artist bios|bio writer)\b/i.test(text)||/\b(write|create|draft|make|build)\b.{0,40}\bbios?\b/i.test(text))&&!(/\b(epk|press kit)\b/i.test(text));}
