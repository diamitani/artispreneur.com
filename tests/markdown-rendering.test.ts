import test from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import Markdown from "../components/agent/Markdown";
(globalThis as any).React=React;
test("agent and Library previews render budget tables as accessible scrolling tables",()=>{
 const html=renderToStaticMarkup(React.createElement(Markdown,{text:"| Scenario | Remaining |\n|---|---:|\n| Without video | $400 |\n| With video | -$100 |"}));
 assert.match(html,/<table/);assert.match(html,/<th[^>]*>Scenario<\/th>/);assert.match(html,/<td[^>]*>\$400<\/td>/);assert.match(html,/overflow-x-auto/);assert.match(html,/aria-label="Scrollable document table"/);assert.match(html,/tabindex="0"/);
 assert.doesNotMatch(html,/\|---/);
});
test("extended Markdown retains safety filtering for active HTML and links",()=>{
 const html=renderToStaticMarkup(React.createElement(Markdown,{text:"<script>alert(1)</script>\n\n[bad](javascript:alert(1))\n\n~~Removed~~"}));
 assert.doesNotMatch(html,/<script|href="javascript:/);assert.match(html,/<del>Removed<\/del>/);
});

test("scroll-to-latest footer does not intercept Library and document buttons across the chat",()=>{
 const source=readFileSync("components/agent/ArtispreneurThread.tsx","utf8");
 assert.match(source,/ViewportFooter className="pointer-events-none/);
 assert.match(source,/ScrollToBottom\s+className="pointer-events-auto/);
});
