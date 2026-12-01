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
const escapeRegExp=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
/** Sentence-initial capitals copied from the artist's text read as errors when the
 * phrase lands mid-sentence ("X's Debut single is..."). Lowercase the first word
 * when its lowercase form also occurs in the source, keeping capitals only for
 * words the artist always capitalizes (proper nouns). */
const midSentenceCase=(phrase:string,src:string)=>{
 const first=phrase.split(' ')[0];
 if(!/^[A-Z]/.test(first))return phrase;
 const lower=first.toLocaleLowerCase();
 return new RegExp(`\\b${escapeRegExp(lower)}\\b`).test(src)?lower+phrase.slice(first.length):phrase;
};

/** Reject fields that cannot be traced literally to an authenticated user turn.
 * This is a copy-source boundary, not external verification of artist claims. */
export function buildSourceBoundBio(facts:BioFacts, userSource:string){
 const missing=Object.entries(facts).filter(([,v])=>v&&!norm(userSource).includes(norm(v))).map(([k])=>k);
 if(missing.length)return {error:`These fields are not present in the artist's supplied text: ${missing.join(', ')}. Omit unsupported fields or ask for confirmation.`,content:null};
 const name=facts.artistName;
 const role=facts.roles;
 const article=role&&/^[aeiou]/i.test(role)?'an':'a';
 const intro=`${name}${role?` is ${article} ${role}`:''}${facts.city?` based in ${facts.city}`:''}${facts.genre&&!norm(role??'').includes(norm(facts.genre))?`, making ${facts.genre}`:''}.`;
 const origin=facts.startedYear?`${name} began composing in ${facts.startedYear}.`:'';
 const releaseDesc=facts.releaseDescription?midSentenceCase(facts.releaseDescription,userSource):undefined;
 const release=facts.releaseTitle?`${name}'s ${releaseDesc||'release'} is "${facts.releaseTitle}"${facts.releaseYear?`, released in ${facts.releaseYear}`:''}.`:'';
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

export function isBioCompletionRequest(text: string) {
 const explicitSkills = text.match(/\b(?:run|use)\s+([a-z]+(?:-[a-z]+)+)\b/gi) ?? [];
 if (explicitSkills.some(skill => !/\bcreate-an-artist-bio$/i.test(skill))) return false;
 if (/\b(epk|press kit)\b/i.test(text)) return false;
 // Mentioning a missing bio while requesting profile setup is not a bio request.
 return /\b(?:run|use)\s+create-an-artist-bio\b/i.test(text)
  || /\buse\s+(?:(?:your|the|an?)\s+)?artist\s+bio\s+(?:writer\s+)?skill\b/i.test(text)
  || /\bsave\s+(?:all\s+)?(?:four|4)\s+(?:artist\s+)?bio\s+drafts?\b/i.test(text)
  || /\b(?:write|create|draft|make|build|rewrite|finish)\s+(?:(?:me|my|an?|the|our|some|four|4)\s+)*(?:(?:short|long|artist|spotify|press)\s+)*bios?\b/i.test(text);
}
