/** Leave the final model step for an answer, not another tool loop. */
export function finalAnswerStep(stepNumber: number, maxSteps: number): boolean {
  return stepNumber >= Math.max(0, maxSteps - 1);
}

const SINGLE_DOCUMENT_SKILLS = new Set(['analyze-social-media-engagement','create-content-calendar','generate-social-media-content','create-split-sheet-agreement','create-brand-logo','write-brand-guidelines','license-music','create-llc']);

/** These skills deliver a single document containing their requested sections.
 * A receipt must contain a real persisted item, never just generated text. */
export function completedSingleDocumentSkill(steps: readonly {toolResults?: readonly {toolName:string;output?:unknown}[]}[]): boolean {
 let selected=false;
 for(const step of steps){
  for(const result of step.toolResults??[]){
   if(!result.output||typeof result.output!=='object')continue;
   const output=result.output as Record<string,unknown>;
   if(result.toolName==='use_skill'&&typeof output.skill==='string'&&SINGLE_DOCUMENT_SKILLS.has(output.skill)&&!output.locked&&!output.error)selected=true;
   if(selected&&result.toolName==='create_document'&&typeof output.item_id==='string'&&output.item_id.length>0&&!output.error&&output.saved!==false)return true;
  }
 }
 return false;
}

/** A single-document skill was selected but no create_document attempt exists yet.
 * Free-pool models sometimes stop after use_skill with reasoning but no visible
 * output, leaving the artist with an error notice and no document. Forcing the
 * document call keeps the turn from finishing empty-handed. Only force once the
 * clarifying exchange has happened (an earlier assistant text exists), so first
 * contact can still ask questions instead of writing a fact-free document. */
export function pendingSingleDocumentSkill(
 steps: readonly {toolResults?: readonly {toolName:string;output?:unknown}[] }[],
 hasPriorAssistantText: boolean,
): boolean {
 if (!hasPriorAssistantText) return false;
 let selected = false;
 for (const step of steps) {
  for (const result of step.toolResults ?? []) {
   if (result.toolName === 'create_document') return false; // an attempt already ran (saved or errored)
   if (!result.output || typeof result.output !== 'object') continue;
   const output = result.output as Record<string, unknown>;
   if (result.toolName === 'use_skill' && typeof output.skill === 'string' && SINGLE_DOCUMENT_SKILLS.has(output.skill) && !output.locked && !output.error) selected = true;
  }
 }
 return selected;
}

/** A single-document skill was just selected on first contact (no earlier assistant text)
 * and nothing has been saved. Free-pool models often end that step with no visible text,
 * which surfaces as "The model stopped without a final answer". Forcing a text-only step
 * makes the model ask its clarifying questions (or confirm the details it has). */
export function firstContactSingleDocumentSkill(
 steps: readonly {toolResults?: readonly {toolName:string;output?:unknown}[] }[],
 hasPriorAssistantText: boolean,
): boolean {
 if (hasPriorAssistantText) return false;
 let selected = false;
 for (const step of steps) {
  for (const result of step.toolResults ?? []) {
   if (result.toolName === 'create_document') return false;
   if (!result.output || typeof result.output !== 'object') continue;
   const output = result.output as Record<string, unknown>;
   if (result.toolName === 'use_skill' && typeof output.skill === 'string' && SINGLE_DOCUMENT_SKILLS.has(output.skill) && !output.locked && !output.error) selected = true;
  }
 }
 return selected;
}

/** Stop a tool loop at its step cap, but grant ONE grace step when the run
 * reaches the cap with no visible text in any step. prepareStep forces
 * toolChoice:"none" from finalAnswerStep onward, so the grace step is
 * text-only: a model that answers its forced final step with empty content
 * gets one more chance instead of ending the run in silence. Runs that
 * already produced text stop at the cap exactly as before. */
export function stopWhenAnswered(maxSteps: number) {
  return ({ steps }: { steps: readonly { text?: string }[] }): boolean => {
    if (steps.length < maxSteps) return false;
    if (steps.length >= maxSteps + 1) return true;
    return steps.some((s) => (s.text ?? "").trim().length > 0);
  };
}
