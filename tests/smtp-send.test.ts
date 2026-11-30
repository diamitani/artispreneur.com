import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateSmtpInput, validateSendInput, sanitizeSmtpError, encryptSmtpPassword, decryptSmtpPassword} from '../lib/email/smtp';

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
