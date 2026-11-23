/** Leave the final model step for an answer, not another tool loop. */
export function finalAnswerStep(stepNumber: number, maxSteps: number): boolean {
  return stepNumber >= Math.max(0, maxSteps - 1);
}

/** These skills deliver a single document containing their requested sections.
 * A receipt must contain a real persisted item, never just generated text. */
export function completedSingleDocumentSkill(steps: readonly {toolResults?: readonly {toolName:string;output?:unknown}[]}[]): boolean {
 const skills=new Set(['analyze-social-media-engagement','create-content-calendar','generate-social-media-content','create-split-sheet-agreement','create-brand-logo','write-brand-guidelines','license-music']);
 let selected=false;
 for(const step of steps){
  for(const result of step.toolResults??[]){
   if(!result.output||typeof result.output!=='object')continue;
   const output=result.output as Record<string,unknown>;
   if(result.toolName==='use_skill'&&typeof output.skill==='string'&&skills.has(output.skill)&&!output.locked&&!output.error)selected=true;
   if(selected&&result.toolName==='create_document'&&typeof output.item_id==='string'&&output.item_id.length>0&&!output.error&&output.saved!==false)return true;
  }
 }
 return false;
}
