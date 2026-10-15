import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knownUsageTotal } from '../../lib/ai/known-usage';
test('successful measured streams settle exact usage including zero', () => {
 assert.equal(knownUsageTotal(false, {inputTokens:12, outputTokens:3}),15);
 assert.equal(knownUsageTotal(false, {inputTokens:0, outputTokens:0}),0);
});
test('failed, missing and invalid usage retain their reserve', () => {
 assert.equal(knownUsageTotal(true,{inputTokens:12,outputTokens:3}),undefined);
 for (const usage of [undefined, {}, {inputTokens:1}, {inputTokens:-1,outputTokens:2}, {inputTokens:1.5,outputTokens:2}, {inputTokens:NaN,outputTokens:2}, {inputTokens:Infinity,outputTokens:2}, {inputTokens:Number.MAX_SAFE_INTEGER,outputTokens:1}]) assert.equal(knownUsageTotal(false,usage),undefined);
});
