import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateSmtpInput, validateSendInput, sanitizeSmtpError, encryptSmtpPassword, decryptSmtpPassword, isPublicIp, assertPublicMailHost} from '../lib/email/smtp';

// key-crypto reads this at call time, so setting it before the crypto test runs is enough.
process.env.BYOK_ENCRYPTION_KEY = process.env.BYOK_ENCRYPTION_KEY || 'a'.repeat(64);

test('smtp settings validation accepts a normal .co.uk webmail login',()=>{
 const v=validateSmtpInput({label:'Press email',host:'mail.creepzartist.co.uk',port:465,secure:true,username:'contact@creepzartist.co.uk',password:'secret-pass',fromAddress:'contact@creepzartist.co.uk',fromName:'Creepzz'});
 assert.ok(!('error' in v), JSON.stringify(v));
 if(!('error' in v)){assert.equal(v.port,465);assert.equal(v.secure,true);assert.equal(v.fromAddress,'contact@creepzartist.co.uk');}
});

test('smtp settings validation rejects bad host, port, from address',()=>{
 const base={label:'x',host:'mail.example.co.uk',port:465,username:'u',password:'p',fromAddress:'u@example.co.uk'};
 assert.ok('error' in validateSmtpInput({...base,host:'not a host'}));
 assert.ok('error' in validateSmtpInput({...base,host:'localhost'}));
 assert.ok('error' in validateSmtpInput({...base,port:0}));
 assert.ok('error' in validateSmtpInput({...base,port:70000}));
 assert.ok('error' in validateSmtpInput({...base,port:'abc'}));
 assert.ok('error' in validateSmtpInput({...base,fromAddress:'nope'}));
 assert.ok('error' in validateSmtpInput({...base,password:''}));
 assert.ok('error' in validateSmtpInput(null));
 // port arrives as a string from some clients; numeric strings are fine
 const v=validateSmtpInput({...base,port:'587'});
 assert.ok(!('error' in v)); if(!('error' in v)) assert.equal(v.port,587);
});

test('send input validation: one recipient, one-line subject, bounded body',()=>{
 assert.ok('error' in validateSendInput({to:'a@b.co',subject:'',text:'hi'}));
 assert.ok('error' in validateSendInput({to:'a@b.co',subject:'line1\nline2',text:'hi'}));
 assert.ok('error' in validateSmtpInput === false); // sanity: different validator
 assert.ok('error' in validateSendInput({to:'nope',subject:'s',text:'hi'}));
 assert.ok('error' in validateSendInput({to:'a@b.co',subject:'s'}));
 const ok=validateSendInput({to:'radio@bbc.co.uk',subject:'New music from Creepzz',text:'Hello...'});
 assert.ok(!('error' in ok));
});

test('smtp password envelope round-trips and never stores plaintext',()=>{
 const userId='11111111-2222-3333-4444-555555555555';
 const enc=encryptSmtpPassword(userId,'mailbox-pass-123');
 assert.ok(!enc.includes('mailbox-pass-123'));
 assert.equal(decryptSmtpPassword(userId,enc),'mailbox-pass-123');
 // AAD binds the envelope to the user: another user cannot decrypt it
 assert.throws(()=>decryptSmtpPassword('99999999-2222-3333-4444-555555555555',enc));
});

test('smtp errors are sanitized of addresses and capped',()=>{
 const e=sanitizeSmtpError(new Error('Invalid login: 535 user contact@creepzartist.co.uk rejected'));
 assert.ok(!e.includes('contact@creepzartist.co.uk'));
 assert.ok(e.length<=200);
});

test('only submission ports 465/587 pass validation',()=>{
 const base={label:'x',host:'mail.example.co.uk',username:'u',password:'p',fromAddress:'u@example.co.uk'};
 assert.ok(!('error' in validateSmtpInput({...base,port:465})));
 assert.ok(!('error' in validateSmtpInput({...base,port:587})));
 for (const p of [25,2525,26,110,143,993]) assert.ok('error' in validateSmtpInput({...base,port:p}), `port ${p} must be rejected`);
});

test('isPublicIp blocks private, loopback, link-local, metadata, CGNAT and doc ranges',()=>{
 const blocked=['127.0.0.1','10.0.0.5','10.255.255.1','192.168.1.1','172.16.0.1','172.31.255.1','169.254.169.254','169.254.1.1','100.64.0.1','0.0.0.0','224.0.0.1','255.255.255.255','192.0.2.1','198.51.100.1','203.0.113.1','::1','::','fd00::1','fc12::1','fe80::1','ff02::1','2001:db8::1','64:ff9b::808:808','::ffff:127.0.0.1','::ffff:10.1.1.1','::ffff:169.254.169.254'];
 for (const ip of blocked) assert.equal(isPublicIp(ip),false,`${ip} must be blocked`);
 const allowed=['8.8.8.8','1.1.1.1','172.32.0.1','100.63.255.1','11.0.0.1','::ffff:8.8.8.8','2606:4700:4700::1111','2a00:1450:4001:830::2004'];
 for (const ip of allowed) assert.equal(isPublicIp(ip),true,`${ip} must be allowed`);
});

test('assertPublicMailHost: blocks non-submission ports and non-public destinations',async()=>{
 // ports
 assert.ok('error' in await assertPublicMailHost('8.8.8.8',25));
 assert.ok('error' in await assertPublicMailHost('8.8.8.8',2525));
 assert.deepEqual(await assertPublicMailHost('8.8.8.8',465),{addresses:['8.8.8.8']});
 // literal private/metadata IPs never touch DNS and are blocked
 assert.ok('error' in await assertPublicMailHost('127.0.0.1',465));
 assert.ok('error' in await assertPublicMailHost('169.254.169.254',465));
 assert.ok('error' in await assertPublicMailHost('10.0.0.1',587));
 assert.ok('error' in await assertPublicMailHost('::1',465));
 // hostname resolving to a loopback (via /etc/hosts, no network needed)
 assert.ok('error' in await assertPublicMailHost('localhost',465));
});
