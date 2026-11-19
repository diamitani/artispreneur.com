import test from "node:test";
import assert from "node:assert/strict";
import {publishingSplitInput,masterSplitInput,trackAgreementInput} from "../lib/catana/split-input";
const writer={contributor_name:"QA Writer",role:"Writer",writer_share_percent:100,publisher_share_percent:0,total_composition_share_percent:100};
const master={contributor_name:"QA Artist",role:"Artist",ownership_percent:100,revenue_share_percent:100};
test("catalog split inputs preserve unknown optional fields rather than fabricating them",()=>{
 assert.deepEqual(publishingSplitInput.parse(writer),writer);assert.deepEqual(masterSplitInput.parse(master),master);
 assert.equal(publishingSplitInput.safeParse({...writer,email:""}).success,true);
});
test("catalog writes reject malformed rows before they can break export or claim valid totals",()=>{
 for(const bad of [null,"text",{}, {...writer,total_composition_share_percent:-1},{...writer,writer_share_percent:101},{...writer,total_composition_share_percent:"100"},{...writer,contributor_name:""},{...writer,email:"invalid"}])assert.equal(publishingSplitInput.safeParse(bad).success,false);
 for(const bad of [null,{}, {...master,ownership_percent:-10},{...master,revenue_share_percent:101}])assert.equal(masterSplitInput.safeParse(bad).success,false);
});
test("agreement input accepts an unsigned draft but not arbitrary malformed data",()=>{
 assert.equal(trackAgreementInput.safeParse({id:"qa",agreement_type:"production",title:"Agreement draft",parties:[],status:"draft",effective_date:""}).success,true);
 assert.equal(trackAgreementInput.safeParse({status:"signed"}).success,false);
});
