import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import CatalogChecklist from "../components/catalog/CatalogChecklist";
(globalThis as any).React=React;
const render=(value:unknown,score:number|null=0)=>renderToStaticMarkup(React.createElement(CatalogChecklist,{value,score}));
test("saved metadata fixes are readable and a zero completeness score stays zero",()=>{
 const html=render({method:"metadata-checklist-v1",recommendations:["Upload the audio master.","Supply a valid ISRC."]});
 assert.match(html,/Next catalog fixes/);assert.match(html,/0% metadata completeness/);assert.match(html,/Upload the audio master/);assert.match(html,/not a royalty search or rights clearance/);
});
test("absent or malformed stored checklists do not fabricate findings",()=>{
 for(const value of [null,[],{}, {method:"other",recommendations:["bad"]},{method:"metadata-checklist-v1",recommendations:[{},null,""]}])assert.equal(render(value),"");
 const html=render({method:"metadata-checklist-v1",recommendations:["<script>bad()</script>"]},null);assert.doesNotMatch(html,/<script>|% metadata/);assert.match(html,/&lt;script&gt;/);
});
