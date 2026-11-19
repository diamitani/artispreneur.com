/** Temporary owner-approved QA session allowance. Remove after the session.
 * No tier, credit or provider-limit override. Fixed expiry fails closed. */
const QA_USER_ID = "ebe93d9c-1215-4cfb-b094-72c54cefc57c";
const QA_EXPIRES_AT = Date.parse("2026-11-20T12:00:00Z");
export function qaSessionMessageLimit(userId: string, standard: number | null, now = new Date()): number | null {
  return standard === 20 && userId === QA_USER_ID && now.getTime() < QA_EXPIRES_AT ? 200 : standard;
}
