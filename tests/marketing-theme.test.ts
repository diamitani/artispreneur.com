import test from "node:test";
import assert from "node:assert/strict";
import { hasMusicMarketingTheme } from "../lib/marketing-theme";
import { LEARNING_PATHS } from "../lib/learning-paths";
import { getCourse } from "../lib/content";
import { getSkill } from "../lib/skills/catalog";
test("theme applies only to dark subpages, keeping white revamp routes and app light",()=>{
 for(const p of ['/agents','/catalog','/contracts','/split-sheets','/academy/how-to-register-an-e-i-n','/directory','/playbuild'])assert.ok(hasMusicMarketingTheme(p),p);
 for(const p of ['/','/product','/solutions','/pricing','/about','/services/get-ein','/for-managers','/app/home','/app/agents','/app/catalog','/login','/signup','/auth/callback','/artists/pat-dia','/epk/pat-dia'])assert.ok(!hasMusicMarketingTheme(p),p);
});
test("learning links resolve both directions",()=>{
 for(const p of LEARNING_PATHS){assert.ok(getCourse(p.course),p.course);assert.ok(getSkill(p.skill),p.skill);}
 assert.equal(new Set(LEARNING_PATHS.map(p=>p.course)).size,LEARNING_PATHS.length);
});
