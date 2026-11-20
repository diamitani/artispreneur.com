import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditBioLengths, countBioWords} from '../lib/agent/bio-lengths';
import {getSkill} from '../lib/skills/catalog';

test('split draft never upgrades proposed shares to agreement',()=>{
 const skill=getSkill('create-split-sheet-agreement')!;
 assert.match(skill.playbook,/use Proposed% column/);
 assert.match(skill.playbook,/Never infer songwriter\/producer roles/);
 assert.match(skill.playbook,/composition-only draft does not require a master agreement/);
});

test('logo brief keeps spelling and license uncertainty intact',()=>{
 const skill=getSkill('create-brand-logo')!;
 assert.match(skill.playbook,/every referenced letter exists/);
 assert.match(skill.playbook,/Do not assert free-commercial font licensing/);
 assert.match(skill.playbook,/not an importable logo design/);
 assert.match(skill.playbook,/legal clearance remain undone/);
});

test('bio count checks reject false word-count headings before persistence',()=>{
 assert.equal(countBioWords('Mira is a Chicago-based producer.'),5);
 assert.equal(auditBioLengths('## 50-Word Short Bio\nMira makes electronic music.').length,1);
 assert.equal(auditBioLengths('## 5-Word Short Bio\nMira is a Chicago-based producer.').length,0);
 assert.equal(auditBioLengths('## Tagline\n'+Array(16).fill('music').join(' ')).length,1);
 assert.equal(auditBioLengths('## Spotify bio: shorter factual draft\nMira makes electronic music.').length,0);
 assert.equal(auditBioLengths('## 150-word target: shorter draft\nMira makes electronic music.').length,0);
 const source=readFileSync('app/api/chat/tools.ts','utf8');
 assert.ok(source.indexOf('auditBioLengths(content)')<source.indexOf('const cleanContent = content.slice'));
});
test('bio instructions agree on all four lengths and factuality takes priority',()=>{
 const prompt=readFileSync('lib/agent/system-prompt.ts','utf8');
 assert.match(prompt,/50-word short bio, 150-word Spotify bio, and 400-word press bio/);
 assert.doesNotMatch(prompt,/150-word \+ 300-word bios/);
 const bio=getSkill('create-an-artist-bio')!;
 assert.match(bio.playbook,/Accuracy wins over length/);
 assert.match(bio.playbook,/fictional QA identity does not authorize invented biography/);
 assert.match(bio.playbook,/Never invent track titles, gear/);
});

test('budget skill separates a ceiling from cash and actual payments',()=>{
 const budget=getSkill('budget-planning')!;
 assert.match(budget.playbook,/budget ceiling is not proof of available cash/);
 assert.match(budget.playbook,/Do not assume zero spent/);
 assert.match(budget.playbook,/zero-income scenario must be explicitly labeled/);
});

test('calendar uses confirmed assets and checks real row totals',()=>{
 const calendar=getSkill('create-content-calendar')!;
 assert.match(calendar.playbook,/NEW TO CREATE/);
 assert.match(calendar.playbook,/Count actual rows by platform/);
 assert.match(calendar.playbook,/free-looking trial is not a zero-cost guarantee/);
 assert.match(calendar.playbook,/exact weekday\/date/);
});

test('social scripts do not invent unheard audio or distribution',()=>{
 const skill=getSkill('generate-social-media-content')!;
 assert.match(skill.playbook,/Unless audio was actually provided and inspected/);
 assert.match(skill.playbook,/A release date is not proof of distribution destinations/);
 assert.match(skill.playbook,/exact requested count per platform/);
});

test('engagement audit uses like-for-like units and sourced recommendations',()=>{
 const audit=getSkill('analyze-social-media-engagement')!;
 assert.match(audit.playbook,/mismatched denominators/);
 assert.match(audit.playbook,/growth is unknown/);
 assert.match(audit.playbook,/Reels outperform Feed/);
 assert.match(audit.playbook,/do not fill its identity/);
});
