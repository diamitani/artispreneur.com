import type {PublishingSplitEntry,MasterSplitEntry} from "./split-sheets";
import {validateSplits} from "./split-sheets";
import {z} from "zod";
import {publishingSplitInput,masterSplitInput} from "./split-input";
export interface MetadataChecklistInput {
 title:string;artist?:string|null;isrc?:string|null;hasAudio:boolean;lyrics?:string|null;
 bpm?:number|null;musicalKey?:string|null;publishing:PublishingSplitEntry[];master:MasterSplitEntry[];
}
/** A checklist of supplied fields, never a rights, signature or royalty finding. */
export function catalogMetadataChecklist(input:MetadataChecklistInput){
 const publishing=z.array(publishingSplitInput).safeParse(input.publishing);
 const master=z.array(masterSplitInput).safeParse(input.master);
 const validation=validateSplits(publishing.success?publishing.data:[],master.success?master.data:[]);
 if(!publishing.success||!master.success)validation.errors.push("Existing split details need review. Check names, roles and percentages before saving the split pools.");
 let completeness=0;const recommendations:string[]=[];
 if(input.title.trim()&&input.artist?.trim())completeness+=15;else recommendations.push("Add the track title and artist.");
 if(input.hasAudio)completeness+=25;else recommendations.push("Upload the audio master.");
 if(input.isrc&&/^[A-Z]{2}[A-Z0-9]{3}\d{7}$/i.test(input.isrc.replace(/-/g,"")))completeness+=20;else recommendations.push("Supply a valid ISRC from your distributor or issuer.");
 if(validation.is_complete)completeness+=20;else recommendations.push(...validation.errors);
 if(input.lyrics?.trim())completeness+=10;else recommendations.push("Add lyrics, or note that the track is instrumental.");
 if(input.bpm&&input.bpm>=30&&input.bpm<=300)completeness+=5;
 if(input.musicalKey?.trim())completeness+=5;
 recommendations.push("Confirm ownership, signed agreements and any sample clearances before licensing. Metadata and split totals do not verify rights or registrations.");
 return {completeness,validation,recommendations,method:"metadata-checklist-v1" as const};
}
