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
