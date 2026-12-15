/** A single named return intent, not a generic redirect parameter. */
export const EPK_WORKSPACE_HREF = "/app/epk";
export const EPK_INTAKE_HREF = "/intake?continue=epk";
export const EPK_SIGNUP_HREF = `/signup?next=${encodeURIComponent(EPK_INTAKE_HREF)}`;

export function intakeReturnHrefs(intent: unknown) {
  return intent === "epk"
    ? { intake: EPK_INTAKE_HREF, workspace: EPK_WORKSPACE_HREF, epk: true }
    : { intake: "/intake", workspace: "/app/home", epk: false };
}
