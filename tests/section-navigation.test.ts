import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IA_SECTIONS} from '../lib/ia';
import {CATALOG_LINKS,activeNavigationHref,navigationSection} from '../lib/section-navigation';
test('all sidebar sections expose their actual pages',()=>{for(const s of IA_SECTIONS)assert.ok(s.links.length>=2);});
test('workspace query tabs belong to the right section',()=>{assert.equal(navigationSection('/app/workspace','contacts'),'directory');assert.equal(navigationSection('/app/workspace','submissions'),'directory');assert.equal(navigationSection('/app/workspace','record'),'vault');assert.equal(navigationSection('/app/onboarding/website',null),'vault');});
test('only the most specific subpage is current',()=>{const v=IA_SECTIONS.find(s=>s.id==='vault')!;assert.equal(activeNavigationHref(v.links,'/app/vault/contracts/new',null),'/app/vault/contracts');const d=IA_SECTIONS.find(s=>s.id==='directory')!;assert.equal(activeNavigationHref(d.links,'/app/workspace','submissions'),'/app/workspace?tab=submissions');assert.equal(activeNavigationHref(CATALOG_LINKS,'/app/catalog/links',null),'/app/catalog/links');});
