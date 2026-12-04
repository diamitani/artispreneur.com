import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { directorySearchTerms } from '../lib/directory';
import { finalAnswerStep } from '../lib/agent/final-step';

test('directory phrases match words across separate fields', () => {
  assert.deepEqual(directorySearchTerms('venues in Chicago'), ['venues', 'chicago']);
  assert.deepEqual(directorySearchTerms('Chicago, (Chicago)'), ['chicago']);
  assert.deepEqual(directorySearchTerms('*,x.ilike.*'), ['x', 'ilike']);
  assert.equal(directorySearchTerms(Array(20).fill('word').join(' ')).length, 1);
});
test('last step always switches tools off, including a one-step limit', () => {
  assert.equal(finalAnswerStep(0, 10), false);
  assert.equal(finalAnswerStep(8, 10), false);
  assert.equal(finalAnswerStep(9, 10), true);
  assert.equal(finalAnswerStep(0, 1), true);
});
test('free path retries streaming without enabling paid model fallback', () => {
  const source = readFileSync('app/api/chat/route.ts', 'utf8');
  assert.ok(source.includes('isFreeTier ? { streamRetries: 2 } : {}'));
  assert.ok(source.includes('toolChoice: "none" as const'));
  assert.ok(source.includes('return freePoolUnavailableResponse()'));
});
test('intake hides sign-in CTA for signed-in users', () => {
  const source = readFileSync('components/intake/IntakeWizard.tsx', 'utf8');
  assert.ok(source.includes('{!signedIn && ('));
  assert.ok(source.includes('Already have an account? Sign in'));
  assert.ok(source.includes('Skip to my workspace'));
});
