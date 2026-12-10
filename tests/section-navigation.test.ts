import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IA_SECTIONS, sectionForPath } from '../lib/ia';
import { CATALOG_LINKS, activeNavigationHref, navigationSection } from '../lib/section-navigation';

test('the core areas are top-level sections, not tucked inside another', () => {
  assert.deepEqual(
    IA_SECTIONS.map((s) => s.label).sort(),
    ['Academy', 'Agent', 'Artist Shop', 'Catalog', 'Contracts', 'Directory', 'Docs', 'Files', 'Home', 'More', 'Profile', 'Settings'].sort(),
  );
  assert.equal(new Set(IA_SECTIONS.map((s) => s.id)).size, IA_SECTIONS.length);
});

test('all sidebar sections expose their actual pages', () => {
  for (const s of IA_SECTIONS) {
    assert.ok(s.links.length >= 2, `${s.id} needs sub-pages`);
    assert.ok(s.links.some((l) => l.href === s.href), `${s.id} door must be one of its own pages`);
  }
});

test('every sub-link lights its own section', () => {
  for (const s of IA_SECTIONS) {
    for (const l of s.links) {
      const [path, q] = l.href.split('?');
      const tab = q ? new URLSearchParams(q).get('tab') : null;
      assert.equal(navigationSection(path, tab), s.id, `${l.href} should light ${s.id}`);
    }
  }
});

test('core pages land in their own section', () => {
  assert.equal(sectionForPath('/app/profile'), 'profile');
  assert.equal(sectionForPath('/app/epk/abc'), 'profile');
  assert.equal(sectionForPath('/app/catalog/upload'), 'catalog');
  assert.equal(sectionForPath('/app/contracts'), 'contracts');
  assert.equal(sectionForPath('/app/contracts/all'), 'contracts');
  assert.equal(sectionForPath('/app/contracts/new'), 'contracts');
  assert.equal(sectionForPath('/app/contracts/identity'), 'contracts');
  assert.equal(sectionForPath('/app/contracts/3f2c9c1e-0000-4000-8000-000000000000'), 'contracts');
  assert.equal(sectionForPath('/app/files'), 'files');
  assert.equal(sectionForPath('/app/library'), 'files');
  // Old Vault links still land somewhere sensible while the redirects forward them.
  assert.equal(sectionForPath('/app/vault/contracts/new'), 'contracts');
  assert.equal(sectionForPath('/app/vault/identity'), 'contracts');
  assert.equal(sectionForPath('/app/vault'), 'files');
  assert.equal(sectionForPath('/academy/dashboard'), 'academy');
  assert.equal(sectionForPath('/learn/some-course'), 'academy');
  assert.equal(sectionForPath('/app/settings/keys'), 'settings');
  assert.equal(sectionForPath('/app/connections'), 'settings');
  assert.equal(sectionForPath('/app'), 'agents');
  assert.equal(sectionForPath('/app/threads/x'), 'agents');
});

test('workspace query tabs belong to the right section', () => {
  assert.equal(navigationSection('/app/workspace', 'contacts'), 'directory');
  assert.equal(navigationSection('/app/workspace', 'submissions'), 'directory');
  assert.equal(navigationSection('/app/workspace', 'record'), 'profile');
  assert.equal(navigationSection('/app/workspace', 'library'), 'files');
  assert.equal(navigationSection('/app/onboarding/website', null), 'catalog');
});

test('only the most specific subpage is current', () => {
  const c = IA_SECTIONS.find((s) => s.id === 'contracts')!;
  assert.equal(activeNavigationHref(c.links, '/app/contracts/new', null), '/app/contracts/new');
  assert.equal(activeNavigationHref(c.links, '/app/contracts/all', null), '/app/contracts/all');
  assert.equal(activeNavigationHref(c.links, '/app/contracts/abc', null), '/app/contracts');
  assert.equal(activeNavigationHref(c.links, '/app/contracts', null), '/app/contracts');
  const f = IA_SECTIONS.find((s) => s.id === 'files')!;
  assert.equal(activeNavigationHref(f.links, '/app/library', null), '/app/library');
  const d = IA_SECTIONS.find((s) => s.id === 'directory')!;
  assert.equal(activeNavigationHref(d.links, '/app/workspace', 'submissions'), '/app/workspace?tab=submissions');
  assert.equal(activeNavigationHref(CATALOG_LINKS, '/app/catalog/links', null), '/app/catalog/links');
  const a = IA_SECTIONS.find((s) => s.id === 'academy')!;
  assert.equal(activeNavigationHref(a.links, '/academy/dashboard', null), '/academy/dashboard');
});

test('Contracts sits right after Catalog, and Files is the old Vault door', () => {
  const ids = IA_SECTIONS.map((s) => s.id);
  assert.equal(ids.indexOf('contracts'), ids.indexOf('catalog') + 1);
  assert.ok(!ids.includes('vault' as never), 'the Vault section is gone: it is just Files now');
  assert.equal(IA_SECTIONS.find((s) => s.id === 'files')!.href, '/app/files');
});
