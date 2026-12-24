/** Chat tool that keeps the EIN walkthrough in order. No database writes, no tax IDs. */
import { tool } from "ai";
import { z } from "zod";
import { EIN_QUESTIONS, IRS_EIN_URL, irsWindow, nextEinStep } from "@/lib/register-business/ein-workflow";

export const EIN_WORKFLOW_TOOL_NAME = "ein_workflow";

export function createEinWorkflowTool(now: () => Date = () => new Date()) {
  return tool({
    description:
      "Run the EIN walkthrough one question at a time; the goal is that the portal runner files it for the artist once they give permission. Call it when the artist wants to get an EIN, and again after each answer with ALL answers so far. " +
      "Ask only the returned question. Skip a question only if the artist already told you the answer. NEVER ask for or pass an SSN, ITIN or EIN.",
    inputSchema: z.object({
      answers: z.object(Object.fromEntries(EIN_QUESTIONS.map((q) => [q.key, z.string().max(300).optional()]))).describe("Only what the artist said. Use \"none\" for a skipped trade name."),
    }),
    execute: async ({ answers }) => {
      const step = nextEinStep(answers);
      const autofill = process.env.ROYALTIES_ALLOW_UNVERIFIED_TEMPLATES === "true";
      return {
        ...step,
        irs_hours: irsWindow(now()).note,
        irs_url: IRS_EIN_URL,
        ...(step.status === "review"
          ? {
              next: autofill
                ? "Show the answer sheet. Only after the artist says yes, call plan_royalty_registration with destination irs-ein and purpose ein, and give the review link."
                : "Show the answer sheet and the IRS link. Browser auto-fill is not switched on yet, so the artist fills the IRS form from this sheet and submits it. Do not say anything was filed.",
            }
          : {}),
      };
    },
  });
}
