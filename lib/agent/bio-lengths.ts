/** Word-count truth for labeled bio sections. Does not verify biography facts. */
export function countBioWords(text: string): number {
  return (text.replace(/[*_`]/g, "").match(new RegExp("[\\p{L}\\p{N}]+(?:['’.-][\\p{L}\\p{N}]+)*", "gu")) ?? []).length;
}

export function auditBioLengths(content: string): string[] {
  const lines = content.split(/\r?\n/);
  const issues: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const heading = lines[i].match(/^#{1,6}\s+(.+)$/)?.[1];
    if (!heading) continue;
    let end = i + 1;
    while (end < lines.length && !/^#{1,6}\s/.test(lines[end])) end++;
    const words = countBioWords(lines.slice(i + 1, end).join(" "));
    const target = heading.match(/\b(\d{1,4})[ -]+words?\b/i)?.[1];
    // Explicitly labeled targets/drafts do not claim to meet that count.
    const aspirational = /\b(target|shorter|draft|up to|under|at most)\b/i.test(heading);
    if (target && !aspirational && words !== Number(target)) {
      issues.push(`${heading}: contains ${words} words, not ${target}. Correct the count or label it as a shorter factual draft. Never add unsupported facts to meet a target.`);
    }
    if (/^tagline\b/i.test(heading) && words > 15) issues.push(`Tagline contains ${words} words; the maximum is 15.`);
  }
  return issues;
}
