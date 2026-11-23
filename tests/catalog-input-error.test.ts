import test from "node:test";
import assert from "node:assert/strict";
import {z} from "zod";
import {publishingSplitInput} from "../lib/catana/split-input";
import {catalogInputError} from "../lib/catana/input-error";
test("catalog errors identify the split row and field without leaking supplied contents",()=>{
 const parsed=z.object({publishing_splits:z.array(publishingSplitInput)}).safeParse({publishing_splits:[{contributor_name:"",role:"Writer",writer_share_percent:50,publisher_share_percent:50,total_composition_share_percent:101,email:"secret-not-an-email"}]});
 assert.equal(parsed.success,false);if(parsed.success)return;
 const message=catalogInputError(parsed.error);assert.match(message,/not saved/);assert.match(message,/Publishing splits, row 1, contributor name/);assert.match(message,/composition share/);assert.doesNotMatch(message,/secret-not-an-email/);
});

test("track refreshes do not reset unsaved fields, the chosen tab or save confirmation",async()=>{
 const {readFileSync}=await import("node:fs");const source=readFileSync("components/catalog/TrackPageViewModal.tsx","utf8");
 const guard=source.indexOf("if (hydratedTrackId.current === track.id) return;");
 assert.ok(guard>0);assert.ok(guard<source.indexOf("setEditTitle(track.title"));assert.ok(guard<source.indexOf('setActiveTab("metadata")'));
 assert.match(source,/if \(!isOpen \|\| !track\) \{ hydratedTrackId.current = null; return; \}/);
});

test("mobile catalog navigation does not shrink below its controls and new splits do not invent allocations",async()=>{
 const {readFileSync}=await import("node:fs");const source=readFileSync("components/catalog/TrackPageViewModal.tsx","utf8");
 assert.match(source,/flex shrink-0 border-b border-line bg-card px-6/);
 assert.match(source,/writer_share_percent: 0.0/);assert.match(source,/publisher_share_percent: 0.0/);assert.match(source,/pro_affiliation: ""/);
});

test("a mistaken first split row can be removed and legacy pools are guarded",async()=>{
 const {readFileSync}=await import("node:fs");const source=readFileSync("components/catalog/TrackPageViewModal.tsx","utf8");
 assert.match(source,/Remove writer row/);assert.match(source,/Remove owner row/);assert.doesNotMatch(source,/Splits.length > 1/);
 assert.match(source,/setPubSplits\(safe.publishing/);assert.match(source,/setMasterSplits\(safe.masters/);assert.match(source,/setAgreements\(safe.agreements/);
});

test("closing a dirty catalog editor requires an explicit discard decision",async()=>{
 const {readFileSync}=await import("node:fs");const source=readFileSync("components/catalog/TrackPageViewModal.tsx","utf8");
 assert.match(source,/hasUnsavedChanges \? setConfirmClose\(true\) : onClose\(\)/);assert.match(source,/Keep editing/);assert.match(source,/Discard changes/);assert.match(source,/onChangeCapture/);assert.match(source,/setHasUnsavedChanges\(false\)/);
 assert.match(source,/Add agreement draft/);assert.doesNotMatch(source,/to pre-clear sync placement/);
});

test("audio objects require the correct owner folder and supported bucket",async()=>{
 const {isOwnedCatalogAudio:valid}=await import("../lib/catana/audio-object");
 assert.equal(valid("qa","catalog-audio","qa/song.wav"),true);assert.equal(valid("qa","artist-assets","qa/song.wav"),true);
 for(const path of ["other/song.wav","qa/../other.wav","qa/%2e%2e/other.wav","https://example.com/a.wav","qa/","qa//song.wav"]){assert.equal(valid("qa","catalog-audio",path),false);}
 assert.equal(valid("qa","private-documents","qa/song.wav"),false);
});

test("switching catalog tracks stops and clears the previous recording before fetching",async()=>{
 const {readFileSync}=await import("node:fs");const source=readFileSync("components/catalog/AudioPlayerBar.tsx","utf8");
 assert.ok(source.indexOf('previousAudio?.pause()')<source.indexOf('async function loadAudio'));
 assert.match(source,/previousAudio\?\.removeAttribute\("src"\)/);assert.match(source,/setAudioSrc\(null\)/);assert.match(source,/setDuration\(0\)/);assert.match(source,/onError=/);
});

test("metadata-only catalog tracks cannot start a nonexistent audio player",async()=>{
 const {readFileSync}=await import("node:fs");const modal=readFileSync("components/catalog/TrackPageViewModal.tsx","utf8"),client=readFileSync("components/catalog/CatalogClient.tsx","utf8");
 assert.match(modal,/disabled=\{!track.audio_file_url\}/);assert.match(modal,/No audio uploaded/);assert.match(client,/if \(!track.audio_file_url\) return/);
});

test("malformed saved split rows cannot crash the editor or be silently overwritten",async()=>{
 const {catalogEditorSplits}=await import("../lib/catana/editor-splits");
 for(const value of [{publishing_splits:[null]},{master_splits:{}},{agreements:["bad"]}]){const safe=catalogEditorSplits(value);assert.equal(safe.needsReview,true);assert.ok(Array.isArray(safe.publishing));assert.ok(Array.isArray(safe.masters));assert.ok(Array.isArray(safe.agreements));}
 assert.equal(catalogEditorSplits({}).needsReview,false);
 const {readFileSync}=await import("node:fs");const source=readFileSync("components/catalog/TrackPageViewModal.tsx","utf8");assert.match(source,/if \(savedSplits.needsReview\)/);assert.match(source,/disabled=\{isSaving \|\| savedSplits.needsReview\}/);
});
