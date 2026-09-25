#!/usr/bin/env node
/**
 * Expand sc-for / sc-if and {{ mustaches }} in public/epk-showcase/*.html
 * using the SAMPLE DATA already embedded in each file's x-dc script.
 * Idempotent on already-hydrated files (no-op when no mustaches remain).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "public/epk-showcase");
const SLUGS = ["general", "booking", "partnerships"];

function extractData(html) {
  const m = html.match(/const DATA = (\{[\s\S]*?\});/);
  if (!m) return null;
  return new Function(`return (${m[1]})`)();
}

function getAttr(tag, name) {
  const m = tag.match(new RegExp(name + '="([^"]*)"'));
  return m ? m[1] : null;
}

function resolve(expr, scope) {
  expr = String(expr).trim();
  if (expr === "true") return true;
  if (expr === "false") return false;
  if (expr === "null") return null;
  if (
    (expr.startsWith('"') && expr.endsWith('"')) ||
    (expr.startsWith("'") && expr.endsWith("'"))
  ) {
    return expr.slice(1, -1);
  }
  let cur = scope;
  for (const p of expr.split(".")) {
    if (cur == null) return undefined;
    cur = cur[p];
  }
  return cur;
}

function replaceMustaches(str, scope) {
  return str.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, expr) => {
    const v = resolve(expr, scope);
    if (v == null || v === false) return "";
    return String(v);
  });
}

function findMatchingClose(html, openTag, fromIdx) {
  let i = fromIdx;
  let depth = 0;
  while (i < html.length) {
    const nextOpen = html.indexOf("<" + openTag, i);
    const nextClose = html.indexOf("</" + openTag + ">", i);
    if (nextClose === -1) throw new Error("unclosed " + openTag);
    if (nextOpen !== -1 && nextOpen < nextClose) {
      const ch = html[nextOpen + openTag.length + 1];
      if (ch === " " || ch === ">" || ch === "\n" || ch === "\r" || ch === "\t") {
        depth++;
        i = nextOpen + openTag.length + 1;
        continue;
      }
    }
    depth--;
    if (depth === 0) return nextClose;
    i = nextClose + openTag.length + 3;
  }
  throw new Error("unclosed " + openTag);
}

function processScFor(html, scope) {
  while (true) {
    const start = html.search(/<sc-for\b/);
    if (start === -1) break;
    const tagEnd = html.indexOf(">", start);
    const openTag = html.slice(start, tagEnd + 1);
    const closeStart = findMatchingClose(html, "sc-for", start);
    const inner = html.slice(tagEnd + 1, closeStart);
    const listExpr = (getAttr(openTag, "list") || "")
      .replace(/^\{\{\s*/, "")
      .replace(/\s*\}\}$/, "");
    const asName = getAttr(openTag, "as");
    const list = resolve(listExpr, scope);
    const items = Array.isArray(list) ? list : [];
    const rendered = items
      .map((item) => processAll(inner, { ...scope, [asName]: item }))
      .join("");
    html =
      html.slice(0, start) +
      rendered +
      html.slice(closeStart + "</sc-for>".length);
  }
  return html;
}

function processScIf(html, scope) {
  while (true) {
    const start = html.search(/<sc-if\b/);
    if (start === -1) break;
    const tagEnd = html.indexOf(">", start);
    const openTag = html.slice(start, tagEnd + 1);
    const closeStart = findMatchingClose(html, "sc-if", start);
    const inner = html.slice(tagEnd + 1, closeStart);
    const valueExpr = (getAttr(openTag, "value") || "")
      .replace(/^\{\{\s*/, "")
      .replace(/\s*\}\}$/, "");
    const val = resolve(valueExpr, scope);
    const rendered = val ? processAll(inner, scope) : "";
    html =
      html.slice(0, start) +
      rendered +
      html.slice(closeStart + "</sc-if>".length);
  }
  return html;
}

function processAll(html, scope) {
  let prev;
  do {
    prev = html;
    html = processScFor(html, scope);
    html = processScIf(html, scope);
  } while (html !== prev);
  return replaceMustaches(html, scope);
}

for (const slug of SLUGS) {
  const filePath = path.join(DIR, `${slug}.html`);
  const raw = fs.readFileSync(filePath, "utf8");
  if (!raw.includes("{{") && !raw.includes("<sc-for") && !raw.includes("<sc-if")) {
    console.log(`${slug}: already hydrated`);
    continue;
  }
  const data = extractData(raw);
  if (!data) {
    console.error(`${slug}: no DATA block found`);
    process.exitCode = 1;
    continue;
  }
  const hydrated = processAll(raw, data);
  if (hydrated.includes("{{")) {
    console.error(`${slug}: leftover mustaches`);
    process.exitCode = 1;
    continue;
  }
  fs.writeFileSync(filePath, hydrated);
  console.log(`${slug}: hydrated (${hydrated.length} bytes)`);
}
