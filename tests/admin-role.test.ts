import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {hasVerifiedAdminRole} from "../lib/admin-role";
test("strict RBAC binds the role to the authenticated user and fails closed",()=>{
 assert.equal(hasVerifiedAdminRole("owner",{user_id:"owner",role:"admin"}),true);
 for(const [id,profile,failed] of [[null,{user_id:"owner",role:"admin"},false],["other",{user_id:"owner",role:"admin"},false],["owner",{user_id:"owner",role:"user"},false],["owner",null,false],["owner",{user_id:"owner",role:"admin"},true]] as const)assert.equal(hasVerifiedAdminRole(id,profile,failed),false);
});
test("admin page uses the shared server gate; bootstrap removal remains blocked",()=>{
 const page=readFileSync("app/(app)/admin/page.tsx","utf8");assert.match(page,/await isAdmin\(\)/);assert.doesNotMatch(page,/OPERATOR_EMAILS/);
});
