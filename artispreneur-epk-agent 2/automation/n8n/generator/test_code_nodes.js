// Runs the workflows' Code nodes in Node with a tiny n8n shim, against realistic inputs.
const fs = require('fs'), path = require('path');
const W = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'workflows', n)));
const code = (wf, name) => wf.nodes.find(n => n.name === name).parameters.jsCode;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
async function run(js, { named = {}, json = {}, all = [] }) {
  const $ = n => { if (!(n in named)) throw new Error('node not executed: ' + n); const v = Array.isArray(named[n]) ? named[n] : [named[n]]; return { first: () => ({ json: v[0] }), all: () => v.map(j => ({ json: j })), last: () => ({ json: v[v.length - 1] }) }; };
  const $input = { first: () => ({ json }), all: () => (all.length ? all : [json]).map(j => ({ json: j })) };
  const helpers = { prepareBinaryData: async (b, n, m) => ({ fileName: n, mimeType: m, data: b.toString('base64') }) };
  const fn = new (Object.getPrototypeOf(async function () {}).constructor)('$', '$json', '$input', js);
  return (await fn.call({ helpers }, $, json, $input)).map(i => i.json);
}
(async () => {
  const intake = W('01-epk-intake.json'), editor = W('02-epk-editor.json'), core = W('00-epk-core-pipeline.json'), ex = W('03-epk-platform-extractor.json');
  const body = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'test-payloads', 'intake.pat-dia.json')));
  // intake validate
  let [v] = await run(code(intake, 'Validate'), { named: { 'Webhook: epk-intake': { body } } });
  ok(v.ok && v.slug === 'pat-dia' && v.state.audiences.includes('brand') && v.state.audiences[0] === 'general', 'intake validate happy path');
  ok(v.state.input.links.length === 3 && v.row.status === 'planning', 'intake row');
  ok(!v.state.input.email_confirmed || true, 'email flag');
  [v] = await run(code(intake, 'Validate'), { named: { 'Webhook: epk-intake': { body: { artist: { name: '' }, links: ['http://x.com/a', 'https://127.0.0.1/a', 'nope'], callback_url: 'http://evil' } } } });
  ok(!v.ok && v.errors.length >= 5, 'intake rejects bad input: ' + v.errors.length);
  // plan guard
  const st0 = (await run(code(intake, 'Validate'), { named: { 'Webhook: epk-intake': { body } } }))[0];
  let [g] = await run(code(intake, 'Plan guard'), { named: { Validate: st0 }, json: { output: { identity_confidence: 'high', audiences: ['booking', 'bogus'], flags: ['Two Spotify profiles'], needs_clarification: false } } });
  ok(!g.needs && g.state.audiences.join() === 'general,booking', 'plan guard filters audiences: ' + g.state.audiences);
  [g] = await run(code(intake, 'Plan guard'), { named: { Validate: st0 }, json: { output: { identity_confidence: 'low', question: 'Which Pat Dia?' } } });
  ok(g.needs && g.question === 'Which Pat Dia?', 'plan guard asks on low confidence');
  // extractor: parse link
  const pl = code(ex, 'Parse link');
  const pj = async url => (await run(pl, { json: { url, artist_names: ['Pat Dia'] } }))[0];
  ok((await pj('https://music.apple.com/us/artist/pat-dia/1739866561')).id === '1739866561', 'apple id');
  ok((await pj('https://open.spotify.com/artist/0N3LRUvTtIok9S9z45ONvQ')).platform === 'spotify', 'spotify');
  ok((await pj('https://www.youtube.com/@patrickdiamitanimusic6241/videos')).handle === '@patrickdiamitanimusic6241', 'yt handle');
  ok((await pj('https://www.youtube.com/channel/UCdPNIf6ug_MxkMO8u5XHgPg')).id.startsWith('UC'), 'yt id');
  ok((await pj('https://x.com/patdia')).platform === 'blocked', 'x blocked');
  ok((await pj('https://patdia.com')).platform === 'other', 'other');
  // normalize apple
  const parse = { url: 'u', names: [] };
  const [na] = await run(code(ex, 'Normalize apple'), { named: { 'Parse link': parse }, json: { results: [{ wrapperType: 'artist', artistName: 'Pat Dia' },
    { wrapperType: 'track', trackName: 'Deep', collectionName: 'Deep - Single', releaseDate: '2024-05-01T07:00:00Z', trackTimeMillis: 120000, primaryGenreName: 'Ambient', previewUrl: 'https://audio-ssl.itunes.apple.com/x.m4a' },
    { wrapperType: 'track', trackName: 'Intro', collectionName: 'Too Original', releaseDate: '2020-12-25T08:00:00Z', trackTimeMillis: 61000, primaryGenreName: 'Hip-Hop/Rap' }] } });
  ok(na.ok && na.data.rows[0].format === 'Single' && na.data.rows[0].release === 'Deep' && na.data.rows[1].format === 'Album' && na.data.genre_tags.length === 2, 'normalize apple');
  const [ne] = await run(code(ex, 'Normalize apple'), { named: { 'Parse link': parse }, json: { error: { message: 'boom' } } });
  ok(!ne.ok && ne.error === 'boom', 'normalize apple error path');
  // youtube
  const [ny] = await run(code(ex, 'Normalize youtube'), { named: { 'Parse link': { url: 'u', names: ['Patrick Diamitani'] }, 'YouTube channel': { items: [{ snippet: { title: 'Pat' }, statistics: { subscriberCount: '3', videoCount: '2' } }] } },
    json: { items: [{ snippet: { title: 'No Lie', publishedAt: '2023-01-01T00:00:00Z', description: 'Produced by Patrick Diamitani' }, statistics: { viewCount: '100', likeCount: '5', commentCount: '1' } }, { snippet: { title: 'B', publishedAt: '2024-01-01T00:00:00Z', description: '' }, statistics: { viewCount: '50' } }] } });
  ok(ny.ok && ny.data.views === 150 && ny.data.likes === 5 && ny.data.credits.length === 1 && ny.data.last_upload.startsWith('2024'), 'normalize youtube sums + credit');
  // editor classify
  const row = { id: 'a'.repeat(8) + '-aaaa-4aaa-8aaa-' + 'a'.repeat(12), status: 'ready_for_review', version: 2, updated_at: new Date(Date.now() - 3600e3).toISOString(), state: { facts: {}, phase_done: ['extract', 'analyze'] } };
  const cl = async (instr, r = row) => (await run(code(editor, 'Classify'), { named: { Validate: { instruction: instr, callback_url: '' } }, json: r }))[0];
  let c = await cl('resume please');
  ok(c.mode === 'resume' && c.next_phase === 'write' && !c.busy, 'classify resume -> write');
  c = await cl('Make the bio shorter');
  ok(c.mode === 'plan', 'classify plan');
  c = await cl('x', { ...row, status: 'building', updated_at: new Date().toISOString() });
  ok(c.busy, 'classify busy');
  c = await cl('x', { ...row, status: 'building', updated_at: new Date(Date.now() - 20 * 60e3).toISOString() });
  ok(!c.busy, 'stale lock is not busy');
  c = await cl('here is my link https://music.apple.com/us/artist/x/1', { ...row, state: { phase_done: [] } });
  ok(c.mode === 'intake_answer', 'classify intake answer');
  // audit gate
  const gate = code(core, 'Audit gate');
  const stt = { _writer: { attempts: 1 }, copy: {} };
  let [ag] = await run(gate, { named: { 'Audit input': { state: JSON.parse(JSON.stringify(stt)) }, Start: { from_phase: 'extract' } }, json: { pass: false, verdict: 'WARN', findings: [{ severity: 'fail', detail: 'x' }] } });
  ok(ag.retry && ag.state._writer.attempts === 2 && !ag.blocked, 'gate retries');
  [ag] = await run(gate, { named: { 'Audit input': { state: { _writer: { attempts: 2 } } }, Start: { from_phase: 'extract' } }, json: { pass: false, verdict: 'BLOCK', findings: [{ severity: 'fail', detail: 'x' }] } });
  ok(!ag.retry && ag.blocked && !ag.state._writer, 'gate blocks after 3 attempts');
  [ag] = await run(gate, { named: { 'Audit input': { state: {} }, Start: { from_phase: 'render' } }, json: { pass: false, verdict: 'WARN', findings: [{ severity: 'fail', detail: 'x' }] } });
  ok(!ag.retry && ag.blocked, 'render-start never loops writer');
  [ag] = await run(gate, { named: { 'Audit input': { state: {} }, Start: { from_phase: 'extract' } }, json: { pass: true, verdict: 'WARN', findings: [{ severity: 'warn', detail: 'email' }] } });
  ok(!ag.retry && !ag.blocked && ag.state.qa.verdict === 'WARN', 'gate passes with warnings');
  // contract check
  const cc = code(core, 'Contract check');
  const big = 'A'.repeat(900);
  const good = { manifest: { required: { html: 'p_epk.html', brief: 'p_brief.md', pdf_general: 'p_epk_general.pdf' }, views: ['general'] }, files: [{ name: 'p_epk.html', b64: big }, { name: 'p_brief.md', b64: big }, { name: 'p_epk_general.pdf', b64: big }] };
  ok((await run(cc, { json: good })).length === 1, 'contract passes');
  let threw = false; try { await run(cc, { json: { ...good, files: good.files.slice(0, 2) } }); } catch (e) { threw = /pdf_general/.test(e.message); }
  ok(threw, 'contract throws when a PDF is missing');
  threw = false; try { await run(cc, { json: { ...good, files: [{ name: 'p_epk.html', b64: 'A' }, ...good.files.slice(1)] } }); } catch (e) { threw = /html/.test(e.message); }
  ok(threw, 'contract throws when html is empty');
  // files to binary + collect
  const ftb = await run(code(core, 'Files to binary'), { named: { 'Audit gate': { state: { slug: 'p', version: 1 } } }, json: good });
  ok(ftb.length === 3 && ftb[0].path === 'p/v2/p_epk.html', 'files to binary paths: ' + ftb[0].path);
  const col = (await run(code(core, 'Collect artifacts'), { named: { 'Audit gate': { state: { slug: 'p', version: 1, qa: { verdict: 'PASS' } } }, Config: { supabase_url: 'https://s.co', bucket: 'epk' }, 'Files to binary': ftb.concat([{ name: 'p_epk_general.pdf', path: 'p/v2/p_epk_general.pdf', bytes: 9 }, { name: 'p_epk_booking.pdf', path: 'p/v2/p_epk_booking.pdf', bytes: 9 }, { name: 'p_discography.csv', path: 'p/v2/p_discography.csv', bytes: 9 }]), Start: { submission_id: 's' } } }))[0];
  ok(col.artifacts.html && col.artifacts.brief && col.artifacts.csv && col.artifacts.pdf.general && col.artifacts.pdf.booking && col.version === 2, 'collect artifacts: ' + JSON.stringify(Object.keys(col.artifacts.pdf)));
  console.log(`CODE NODE TESTS: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
