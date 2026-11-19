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
