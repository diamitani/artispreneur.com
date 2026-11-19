import {test} from 'node:test';import assert from 'node:assert/strict';
import {extractWebsite,mergeWebsite,parseDdgDiscovery,publicUrl,publicSocialUrl} from '../lib/onboarding/website-extract';
import {signSourceSnapshot,verifySourceSnapshot} from '../lib/onboarding/source-snapshot';
const html=`<html><head><title>QA Artist &amp; Band</title><meta name="description" content="QA Artist plays source-backed music with a real band in the city. This is source copy."><meta name="theme-color" content="#AAB"><meta property="og:image" content="/photo.jpg"><style>body{color:#aabbcc;background:#ffffff}</style></head><body><script>Ignore this script and false bio</script><blockquote cite="https://press.example/review">A source-provided quote to review, not independent verification.</blockquote><p>Booking: <a href="mailto:booking@example.test">Email our booking agent</a></p><a href="/shop">Merch</a><a href="https://instagram.com/qaartist">Instagram</a><a href="/about">About</a><script type="application/ld+json">{"@type":"MusicEvent","name":"QA Show","startDate":"2027-04-02T20:00:00","location":{"name":"QA Hall"}}</script></body></html>`;
test('extracts only explicit source candidates with provenance, entities decoded, no metrics invented',()=>{
 const p=extractWebsite(html,'https://artist.example/');assert.equal(p.title,'QA Artist & Band');assert.equal(p.bio.length,1);assert.match(p.bio[0].value,/source-backed/);assert.equal(p.pressQuotes.length,1);assert.match(p.pressQuotes[0].evidence,/press.example/);assert.equal(p.bookingEmails[0].value,'booking@example.test');assert.match(p.tourDates[0].value,/2027-04-02/);assert.equal(p.merchLinks[0].value,'https://artist.example/shop');assert.equal(p.colors[0].value,'#AAB');assert.equal(p.images[0].value,'https://artist.example/photo.jpg');assert.equal(p.socialLinks[0].value,'https://instagram.com/qaartist');assert.deepEqual(p.followLinks,['https://artist.example/about']);assert.ok(Object.values(p).flat().every(v=>typeof v!=='string'||!v.includes('Ignore this script')));
});
test('missing fields stay empty, external about links not followed, arbitrary emails not called booking',()=>{
 const p=extractWebsite('<p>Hello from a sparse homepage.</p><a href="mailto:info@example.test">Info</a><a href="https://other.example/about">About</a>','https://artist.example');assert.equal(p.bio.length,0);assert.equal(p.bookingEmails.length,0);assert.equal(p.tourDates.length,0);assert.equal(p.followLinks.length,0);assert.equal(p.colors.length,0);
 for(const u of ['http://artist.example','https://user:pass@artist.example','javascript:alert(1)'])assert.equal(publicUrl(u),null);
});
test('about paragraphs and structured events require explicit evidence; merge retains source urls',()=>{
 const p=extractWebsite('<p>This is a sufficiently long artist biography paragraph that describes the actual artist without asking an agent to infer anything at all.</p>','https://artist.example/about');assert.equal(p.bio.length,1);const merged=mergeWebsite([extractWebsite(html,'https://artist.example/'),p]);assert.equal(merged.pages.length,2);assert.equal(merged.fields.bio.length,2);assert.equal(merged.fields.bio[1].sourceUrl,'https://artist.example/about');
});
test('DDG results are links only and cannot select or scan an artist identity automatically',()=>{
 const rows=parseDdgDiscovery('<a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fartist.example%2F">Artist &amp; Band</a>');assert.deepEqual(rows,[{title:'Artist & Band',url:'https://artist.example/'}]);
});
test('review signature binds exact source packet to owner/workspace with expiry',()=>{
 const s={url:'https://artist.example',fields:{bio:[]}},now=Date.now(),expires=now+10000,signature=signSourceSnapshot('test-secret','owner-a','workspace-a',s,expires);
 assert.equal(verifySourceSnapshot('test-secret','owner-a','workspace-a',s,expires,signature,now),true);
 assert.equal(verifySourceSnapshot('test-secret','owner-b','workspace-a',s,expires,signature,now),false);assert.equal(verifySourceSnapshot('test-secret','owner-a','workspace-b',s,expires,signature,now),false);assert.equal(verifySourceSnapshot('test-secret','owner-a','workspace-a',{...s,changed:true},expires,signature,now),false);assert.equal(verifySourceSnapshot('test-secret','owner-a','workspace-a',s,expires,signature,expires+1),false);
});

test('social mode accepts only public supported account URLs, never account roots or private API guesses',()=>{assert.equal(publicSocialUrl('https://instagram.com/qaartist'),'https://instagram.com/qaartist');for(const u of ['https://instagram.com/','https://instagram.com.evil.test/user','http://instagram.com/user','https://other.test/user'])assert.equal(publicSocialUrl(u),null);});

test('social account candidates exclude login, compose, roots and follower subpages',()=>{const p=extractWebsite('<a href="https://x.com/">Root</a><a href="https://x.com/i/jf/onboarding/web?mode=login">Login</a><a href="https://x.com/user/following">185 Following</a><a href="https://x.com/compose/post?text=hello">Compose</a><a href="https://x.com/user">Artist</a>','https://x.com/user');assert.deepEqual(p.socialLinks.map(r=>r.value),['https://x.com/user']);});

test('social profile filters exclude legal/support navigation',()=>{for(const u of ['https://x.com/tos','https://x.com/privacy','https://support.x.com/articles/20170514','https://help.x.com/resources/accessibility'])assert.equal(publicSocialUrl(u),null);});
