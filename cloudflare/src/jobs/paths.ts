/** Pure (no Workers imports) so Node tests and src/index.ts can both use it. */
export function isJobsPath(pathname: string): boolean {
  return pathname === "/jobs" || pathname.startsWith("/jobs/");
}
