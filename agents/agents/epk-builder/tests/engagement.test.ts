import { describe, expect, it } from 'vitest';
import { calculateEngagementScore } from '../src/engagement.js';
describe('engagement score',()=>{it('returns a transparent rate score',()=>{const r=calculateEngagementScore({platform:'instagram',followers:1000,likes:50,comments:10,shares:5,retrievedAt:'2026-10-01T00:00:00Z'});expect(r.score).not.toBeNull();expect(r.formula).toContain('followers');});it('does not infer without followers',()=>expect(calculateEngagementScore({platform:'x',likes:10,retrievedAt:'2026-10-01T00:00:00Z'}).score).toBeNull());});
