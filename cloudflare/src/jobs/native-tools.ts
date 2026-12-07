/**
 * Tools the runtime executes itself (no round trip to the app). Pure: no
 * account data, no spend. Everything that touches Supabase, files or paid
 * services is an "app" tool and goes through the signed tool bridge.
 */
import type { JobToolSpec } from "../../../lib/agent/job-contract";
import { EPK_VARIANTS, type EpkVariant } from "../../../lib/epk/variants";

export const REPORT_PROGRESS_TOOL = "report_progress";
export const EPK_VARIANT_TOOL = "get_epk_variant_spec";

export const NATIVE_TOOL_SPECS: readonly JobToolSpec[] = [
  {
    name: REPORT_PROGRESS_TOOL,
    description:
      "Tell the artist what you're doing in this background job, in one short plain-English line (e.g. 'Drafting the booking one-sheet'). Call it when you start a new phase of the work. It doesn't do the work itself.",
    parameters: {
      type: "object",
      properties: { message: { type: "string", maxLength: 160, description: "One short line, present tense." } },
      required: ["message"],
      additionalProperties: false,
    },
    runs: "worker",
  },
  {
    name: EPK_VARIANT_TOOL,
    description:
      "Get the proven section order, required content, CTA, and constraints for an EPK audience variant (general, booking, partnerships, festival, release_campaign). Call this BEFORE drafting an EPK so the document follows the right structure for the artist's goal.",
    parameters: {
      type: "object",
      properties: { variant: { type: "string", enum: Object.keys(EPK_VARIANTS) } },
      required: ["variant"],
      additionalProperties: false,
    },
    runs: "worker",
  },
];

export type NativeOutcome = { output: unknown; progressLabel?: string };

export function isNativeTool(name: string): boolean {
  return NATIVE_TOOL_SPECS.some((t) => t.name === name);
}

export function runNativeTool(name: string, input: unknown): NativeOutcome {
  const args = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  if (name === REPORT_PROGRESS_TOOL) {
    const message = typeof args.message === "string" ? args.message.trim().slice(0, 160) : "";
    return message ? { output: { ok: true }, progressLabel: message } : { output: { ok: false, error: "message is required" } };
  }
  if (name === EPK_VARIANT_TOOL) {
    const variant = String(args.variant ?? "") as EpkVariant;
    if (!(variant in EPK_VARIANTS)) return { output: { error: `unknown variant; use one of ${Object.keys(EPK_VARIANTS).join(", ")}` } };
    return { output: { variant, ...EPK_VARIANTS[variant] } };
  }
  return { output: { error: `unknown tool ${name}` } };
}
