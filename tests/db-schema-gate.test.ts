// Phase 1 gate: every table the code reads with .from('x') must exist in the committed
// production snapshot (docs/db/prod-schema.json), except tables whose migration is
// written but not yet applied (PENDING). Refresh the snapshot with scripts/db-snapshot.mjs.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
const prod = new Set(Object.keys(JSON.parse(readFileSync('docs/db/prod-schema.json', 'utf8'))));
const PENDING = new Set(['computer_credit_tasks', 'stagecraft_waitlist', 'venue_blocked_dates', 'venue_bookings', 'venues']);
const used = new Map<string, string>();
function walk(d: string) {
  for (const n of readdirSync(d)) {
    if (['node_modules', '.next', '.git', 'tests', 'docs'].includes(n)) continue;
    const p = join(d, n); const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(n) && !p.includes('prod-types')) {
      for (const m of Array.from(readFileSync(p, 'utf8').matchAll(/\.from\(\s*["']([a-z][a-z0-9_]+)["']\s*\)/g))) if (!used.has(m[1])) used.set(m[1], p);
    }
  }
}
for (const d of ['app', 'lib', 'components']) walk(d);
const missing = Array.from(used).filter(([t]) => !prod.has(t) && !PENDING.has(t));
console.log(`checked ${used.size} tables used in code`);
assert.deepEqual(missing, [], `Code reads tables missing from production: ${JSON.stringify(missing)}`);
console.log('db-schema-gate ok');
