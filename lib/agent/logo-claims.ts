/** Known unsupported instructions caught in saved brand briefs. Reject, never silently rewrite. */
export function auditLogoBrief(content: string): string[] {
  const issues: string[] = [];
  for (const line of content.split(/\r?\n/)) {
    if (/\bTESS\b/.test(line) && /\b(search|use|check)\b/i.test(line) && !/\b(retired|do not|don't|not use|no longer)\b/i.test(line)) {
      issues.push("Remove the obsolete trademark-search system instruction. Name no search service unless checked against its current official source.");
    }
    if (/canva/i.test(content) && /convert\s+(?:text\s+)?to\s+outlines/i.test(line) && !/\b(unverified|unknown|not verified|do not|don't)\b/i.test(line)) {
      issues.push("Remove unverified Canva outline-conversion instructions. This is a text brief, not a verified workflow or generated vector asset.");
    }
  }
  return Array.from(new Set(issues));
}
