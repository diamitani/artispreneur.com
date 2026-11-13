/**
 * Shared CSS + MCP Apps bridge script for the Artispreneur ChatGPT widgets.
 *
 * Both widgets are fully self-contained: no external fetches, no CDN, no
 * webfonts, no remote images. The CSS uses system fonts only and no url()
 * references; the bridge script performs no network calls and stores
 * nothing. The only outbound host interactions are the guarded
 * window.openai helpers exposed here (follow-up messages, display mode).
 * There is intentionally no tool-calling path: the widgets are read-only.
 *
 * The bridge implements the ui/* JSON-RPC channel over postMessage
 * (ui/initialize, ui/notifications/tool-result, ui/notifications/tool-input)
 * with window.openai aliases as fallback, per WS1-SPEC-RESEARCH.md section 4.
 * Tool input may be null before approval, so widgets render only from tool
 * results and degrade to a plain fallback message when no result arrives.
 *
 * NOTE: the strings below are injected verbatim into widget HTML. They must
 * never contain backticks, "${", or external URL strings.
 */

export const SHARED_CSS = `* { box-sizing: border-box; }
:root {
  color-scheme: light dark;
  --bg: #ffffff; --surface: #f6f6f4; --text: #1a1a1a; --muted: #5f6368;
  --border: #dcdcdc; --accent: #0b57d0; --accent-text: #ffffff; --focus: #0b57d0;
  --ok-bg: #e6f4ea; --ok-text: #137333; --ok-border: #a8dab5;
  --warn-bg: #fef7e0; --warn-text: #7a5b00; --warn-border: #f2d06b;
  --bad-bg: #fce8e6; --bad-text: #a50e0e; --bad-border: #f5a5a0;
}
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --bg: #1b1b1b; --surface: #262626; --text: #e8e8e8; --muted: #b0b0b0;
    --border: #444444; --accent: #8ab4f8; --accent-text: #1a1a1a; --focus: #8ab4f8;
    --ok-bg: #1e3a26; --ok-text: #a8dab5; --ok-border: #2e6b3e;
    --warn-bg: #3a2f10; --warn-text: #f5d67a; --warn-border: #7a5b00;
    --bad-bg: #3d1715; --bad-text: #f5a5a0; --bad-border: #7a2e28;
  }
}
html[data-theme="light"] {
  color-scheme: light;
  --bg: #ffffff; --surface: #f6f6f4; --text: #1a1a1a; --muted: #5f6368;
  --border: #dcdcdc; --accent: #0b57d0; --accent-text: #ffffff; --focus: #0b57d0;
  --ok-bg: #e6f4ea; --ok-text: #137333; --ok-border: #a8dab5;
  --warn-bg: #fef7e0; --warn-text: #7a5b00; --warn-border: #f2d06b;
  --bad-bg: #fce8e6; --bad-text: #a50e0e; --bad-border: #f5a5a0;
}
html[data-theme="dark"] {
  color-scheme: dark;
  --bg: #1b1b1b; --surface: #262626; --text: #e8e8e8; --muted: #b0b0b0;
  --border: #444444; --accent: #8ab4f8; --accent-text: #1a1a1a; --focus: #8ab4f8;
  --ok-bg: #1e3a26; --ok-text: #a8dab5; --ok-border: #2e6b3e;
  --warn-bg: #3a2f10; --warn-text: #f5d67a; --warn-border: #7a5b00;
  --bad-bg: #3d1715; --bad-text: #f5a5a0; --bad-border: #7a2e28;
}
body {
  margin: 0; background: var(--bg); color: var(--text);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  font-size: 16px; line-height: 1.5;
}
.widget { max-width: 680px; margin: 0 auto; padding: 16px; }
h1 { font-size: 20px; line-height: 1.3; margin: 0 0 8px; overflow-wrap: break-word; }
h2 { font-size: 17px; line-height: 1.3; margin: 20px 0 8px; overflow-wrap: break-word; }
p { margin: 0 0 8px; overflow-wrap: break-word; }
.card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.card-header h1 { margin-bottom: 0; }
.subtitle, .muted { color: var(--muted); }
.status-pill, .badge {
  display: inline-block; padding: 4px 10px; border-radius: 999px;
  font-size: 13px; font-weight: 600; white-space: nowrap;
  background: var(--surface); color: var(--text); border: 1px solid var(--border);
}
.status-pill.is-ok, .badge.is-ok { background: var(--ok-bg); color: var(--ok-text); border-color: var(--ok-border); }
.status-pill.is-warn, .badge.is-warn { background: var(--warn-bg); color: var(--warn-text); border-color: var(--warn-border); }
.status-pill.is-bad, .badge.is-bad { background: var(--bad-bg); color: var(--bad-text); border-color: var(--bad-border); }
.progress-label { margin: 12px 0 6px; font-weight: 600; }
.progress-track { height: 8px; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); overflow: hidden; }
.progress-fill { height: 100%; background: var(--accent); }
.check-list { list-style: none; margin: 16px 0 0; padding: 0; }
.check-item { border: 1px solid var(--border); border-left: 4px solid var(--border); border-radius: 8px; background: var(--surface); padding: 12px; margin: 0 0 8px; }
.check-item.is-ok { border-left-color: var(--ok-border); }
.check-item.is-warn { border-left-color: var(--warn-border); }
.check-item.is-bad { border-left-color: var(--bad-border); }
.check-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.check-label { font-weight: 600; }
.next-action { margin: 8px 0 0; color: var(--muted); font-size: 15px; }
.plain-list { margin: 0; padding-left: 20px; }
.plain-list li { margin: 0 0 6px; overflow-wrap: break-word; }
.target-row { display: flex; gap: 8px; flex-wrap: wrap; }
.target { flex: 1 1 120px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); padding: 10px 12px; text-align: center; }
.target-value { font-size: 20px; font-weight: 700; line-height: 1.2; }
.target-label { color: var(--muted); font-size: 13px; }
.chip-row { display: flex; flex-wrap: wrap; gap: 0; }
.chip { display: inline-block; padding: 4px 10px; margin: 0 6px 6px 0; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); font-size: 13px; overflow-wrap: break-word; }
.footnote { color: var(--muted); font-size: 14px; margin-top: 16px; }
.empty-note { color: var(--muted); margin-top: 16px; }
.error-box { border: 1px solid var(--bad-border); border-radius: 8px; background: var(--bad-bg); color: var(--bad-text); padding: 12px; margin-top: 12px; }
.error-box p:last-child { margin-bottom: 0; }
.pending p { color: var(--muted); }
.hint { color: var(--muted); font-size: 14px; margin: 8px 0 0; flex-basis: 100%; }
.actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
.btn {
  font: inherit; min-height: 44px; padding: 10px 16px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--border); background: var(--surface); color: var(--text);
}
.btn-primary { background: var(--accent); border-color: var(--accent); color: var(--accent-text); font-weight: 600; }
.btn:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
details.scaffold { margin-top: 20px; border: 1px solid var(--border); border-radius: 8px; padding: 4px 12px 8px; }
details.scaffold summary { cursor: pointer; font-weight: 600; min-height: 44px; display: flex; align-items: center; }
details.scaffold summary:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
details.scaffold pre {
  white-space: pre-wrap; overflow-wrap: break-word; word-break: break-word;
  background: var(--surface); border: 1px solid var(--border); border-radius: 8px;
  padding: 12px; font-size: 14px; line-height: 1.5; margin: 8px 0 4px;
}
@media (max-width: 480px) {
  .widget { padding: 12px; }
  .actions .btn { flex: 1 1 100%; }
  .check-row { align-items: flex-start; }
}`;

export const BRIDGE_SCRIPT = `(function () {
  'use strict';
  var received = false;
  var fallbackShown = false;
  var pendingData = null;
  var pollCount = 0;
  var POLL_MAX = 15;
  var FALLBACK_MS = 8000;

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function unwrap(value) {
    if (isObject(value) && isObject(value.structuredContent)) return value.structuredContent;
    if (isObject(value) && isObject(value.result) && isObject(value.result.structuredContent)) return value.result.structuredContent;
    return value;
  }

  function deliver(data) {
    var unwrapped = unwrap(data);
    if (!isObject(unwrapped)) return false;
    if (typeof window.__artispreneurRender === 'function') {
      received = true;
      pendingData = null;
      try { window.__artispreneurRender(unwrapped); } catch (e) { /* render errors must not break the bridge */ }
      return true;
    }
    pendingData = unwrapped;
    return false;
  }

  function extractFromParams(params) {
    if (!isObject(params)) return null;
    if (params.structuredContent !== undefined) return params.structuredContent;
    if (params.toolOutput !== undefined) return params.toolOutput;
    if (isObject(params.result)) {
      return params.result.structuredContent !== undefined ? params.result.structuredContent : params.result;
    }
    if (isObject(params.toolResult)) {
      return params.toolResult.structuredContent !== undefined ? params.toolResult.structuredContent : params.toolResult;
    }
    if (isObject(params.output)) return params.output;
    return null;
  }

  function postReply(payload, origin, source) {
    var target = (typeof origin === 'string' && origin && origin !== 'null') ? origin : '*';
    try {
      if (source && typeof source.postMessage === 'function') { source.postMessage(payload, target); return; }
    } catch (e) { /* fall through to parent */ }
    try { window.parent.postMessage(payload, target); } catch (e2) { /* host unreachable; widget keeps its fallback state */ }
  }

  function replyOk(id, origin, source) {
    postReply({ jsonrpc: '2.0', id: id, result: {} }, origin, source);
  }

  function replyError(id, origin, source) {
    postReply({ jsonrpc: '2.0', id: id, error: { code: -32601, message: 'Method not found' } }, origin, source);
  }

  function syncDisplayMode() {
    if (typeof window.__artispreneurOnDisplayMode !== 'function') return;
    var openai = window.openai;
    var mode = openai && typeof openai.displayMode === 'string' ? openai.displayMode : '';
    try { window.__artispreneurOnDisplayMode(mode); } catch (e) { /* label sync is cosmetic */ }
  }

  function applyTheme() {
    var openai = window.openai;
    var theme = openai && typeof openai.theme === 'string' ? openai.theme : '';
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.setAttribute('data-theme', theme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    syncDisplayMode();
  }

  function checkOpenAI() {
    if (pendingData !== null && typeof window.__artispreneurRender === 'function') {
      deliver(pendingData);
    }
    var openai = window.openai;
    if (!openai || typeof openai !== 'object') return;
    applyTheme();
    if (openai.toolOutput !== undefined && openai.toolOutput !== null) {
      if (deliver(openai.toolOutput)) return;
    }
    var meta = openai.toolResponseMetadata;
    if (isObject(meta)) {
      if (meta.structuredContent !== undefined) deliver(meta.structuredContent);
      else if (isObject(meta.result) && meta.result.structuredContent !== undefined) deliver(meta.result.structuredContent);
    }
  }

  function onMessage(event) {
    var data = event.data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { return; }
    }
    if (!isObject(data)) return;
    var method = data.method;
    if (typeof method !== 'string' || method.indexOf('ui/') !== 0) return;
    if (method === 'ui/initialize') {
      applyTheme();
      if (data.id !== undefined && data.id !== null) replyOk(data.id, event.origin, event.source);
      if (isObject(data.params)) {
        var initial = extractFromParams(data.params);
        if (initial !== null) deliver(initial);
      }
      checkOpenAI();
      return;
    }
    if (method === 'ui/notifications/tool-result') {
      var result = extractFromParams(data.params);
      if (result !== null) deliver(result);
      else if (isObject(data.params)) deliver(data.params);
      return;
    }
    if (method === 'ui/notifications/tool-input') {
      checkOpenAI();
      return;
    }
    if (data.id !== undefined && data.id !== null) {
      replyError(data.id, event.origin, event.source);
    }
  }

  window.__artispreneur = {
    sendFollowUp: function (prompt) {
      var openai = window.openai;
      if (openai && typeof openai.sendFollowUpMessage === 'function') {
        try { openai.sendFollowUpMessage({ prompt: prompt }); return true; } catch (e) { return false; }
      }
      return false;
    },
    requestDisplayMode: function (mode) {
      var openai = window.openai;
      if (openai && typeof openai.requestDisplayMode === 'function') {
        try { openai.requestDisplayMode({ mode: mode }); return true; } catch (e) { return false; }
      }
      return false;
    },
    displayMode: function () {
      var openai = window.openai;
      return openai && typeof openai.displayMode === 'string' ? openai.displayMode : '';
    },
    hasFollowUp: function () {
      var openai = window.openai;
      return !!(openai && typeof openai.sendFollowUpMessage === 'function');
    },
    hasDisplayMode: function () {
      var openai = window.openai;
      return !!(openai && typeof openai.requestDisplayMode === 'function');
    }
  };

  window.addEventListener('message', onMessage);

  var pollTimer = setInterval(function () {
    pollCount += 1;
    checkOpenAI();
    if (received || pollCount >= POLL_MAX) clearInterval(pollTimer);
  }, 400);

  setTimeout(function () {
    if (received || fallbackShown) return;
    checkOpenAI();
    if (received) return;
    fallbackShown = true;
    if (typeof window.__artispreneurShowFallback === 'function') {
      try { window.__artispreneurShowFallback(); } catch (e) { /* pending state stays visible */ }
    }
  }, FALLBACK_MS);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { checkOpenAI(); });
  } else {
    checkOpenAI();
  }

  if (window.matchMedia) {
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq && typeof mq.addEventListener === 'function') mq.addEventListener('change', applyTheme);
    } catch (e) { /* system theme changes fall back to CSS media queries */ }
  }
})();`;
