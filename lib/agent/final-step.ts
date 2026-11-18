/** Leave the final model step for an answer, not another tool loop. */
export function finalAnswerStep(stepNumber: number, maxSteps: number): boolean {
  return stepNumber >= Math.max(0, maxSteps - 1);
}
