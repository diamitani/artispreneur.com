/**
 * Release-checklist widget: a focused inline card rendering the
 * check_release_readiness structuredContent (see lib/mcp/public.ts
 * outputSchema + checkReleaseReadiness). Read-only: the only outbound
 * interaction is a "Discuss in chat" follow-up message. All values are
 * rendered with textContent, never interpolated into markup, and only
 * fields present in the tool result are shown.
 *
 * Consumed fields: status, ready_count, total_count, checks[] (key, status,
 * next_action), limitations, plus the error envelope (error) on failures.
 * rubric_version is intentionally not displayed: it is tool metadata, not
 * checklist information for the artist.
 */
import { BRIDGE_SCRIPT, SHARED_CSS } from "./shared";

export const RELEASE_CHECKLIST_WIDGET_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Release checklist</title>
<style>${SHARED_CSS}</style>
</head>
<body>
<main class="widget" id="app">
<div class="pending">
<h1>Release checklist</h1>
<p>Loading your release checklist. If this view stays empty, the same information is in the chat text.</p>
</div>
</main>
<script>
(function () {
  'use strict';

  var LABELS = {
    master: 'Master',
    artwork: 'Artwork',
    metadata: 'Metadata',
    rights: 'Rights',
    distribution: 'Distribution',
    promotion: 'Promotion'
  };

  function isText(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function checkInfo(status) {
    if (status === 'ready') return { label: 'Ready', tone: 'ok' };
    if (status === 'missing') return { label: 'Missing', tone: 'bad' };
    if (status === 'unknown') return { label: 'Unconfirmed', tone: 'warn' };
    return null;
  }

  function overallInfo(status) {
    if (status === 'checklist_complete') return { label: 'Checklist complete', tone: 'ok' };
    if (status === 'needs_action') return { label: 'Needs action', tone: 'bad' };
    if (status === 'needs_confirmation') return { label: 'Needs confirmation', tone: 'warn' };
    return null;
  }

  function discussButton() {
    var wrap = el('div', 'actions');
    var button = el('button', 'btn btn-primary', 'Discuss in chat');
    button.type = 'button';
    button.addEventListener('click', function () {
      var host = window.__artispreneur;
      var sent = false;
      if (host && typeof host.sendFollowUp === 'function') {
        sent = host.sendFollowUp('Help me work through the missing and unconfirmed items in this release checklist, using only the facts I supply.');
      }
      if (!sent && !document.getElementById('followup-hint')) {
        var hint = el('p', 'hint', 'Continue in the chat below. This view is read-only.');
        hint.id = 'followup-hint';
        wrap.appendChild(hint);
      }
    });
    wrap.appendChild(button);
    return wrap;
  }

  function renderFallback() {
    var app = document.getElementById('app');
    if (!app) return;
    app.textContent = '';
    app.appendChild(el('h1', '', 'Release checklist'));
    app.appendChild(el('p', '', 'The checklist could not be loaded in this view. The same information is available in the chat text.'));
    app.appendChild(discussButton());
  }

  window.__artispreneurRender = function (data) {
    var app = document.getElementById('app');
    if (!app) return;
    if (!data || typeof data !== 'object' || Array.isArray(data)) { renderFallback(); return; }
    app.textContent = '';

    if (isText(data.error)) {
      app.appendChild(el('h1', '', 'Release checklist'));
      var box = el('div', 'error-box');
      box.appendChild(el('p', '', data.error));
      box.appendChild(el('p', '', 'The same information is available in the chat text.'));
      app.appendChild(box);
      app.appendChild(discussButton());
      return;
    }

    var header = el('div', 'card-header');
    header.appendChild(el('h1', '', 'Release checklist'));
    var overall = isText(data.status) ? overallInfo(data.status) : null;
    if (overall) {
      header.appendChild(el('span', 'status-pill is-' + overall.tone, overall.label));
    } else if (isText(data.status)) {
      header.appendChild(el('span', 'status-pill', data.status));
    }
    app.appendChild(header);

    var ready = data.ready_count;
    var total = data.total_count;
    if (typeof ready === 'number' && isFinite(ready) && typeof total === 'number' && isFinite(total) && total > 0) {
      var clamped = Math.max(0, Math.min(total, ready));
      app.appendChild(el('p', 'progress-label', clamped + ' of ' + total + ' ready'));
      var track = el('div', 'progress-track');
      track.setAttribute('role', 'progressbar');
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', String(total));
      track.setAttribute('aria-valuenow', String(clamped));
      track.setAttribute('aria-label', 'Release checklist progress');
      var fill = el('div', 'progress-fill');
      fill.style.width = Math.round((clamped / total) * 100) + '%';
      track.appendChild(fill);
      app.appendChild(track);
    }

    var checks = Array.isArray(data.checks) ? data.checks : [];
    if (checks.length === 0) {
      app.appendChild(el('p', 'empty-note', 'No checklist items were returned. The same information is in the chat text.'));
    } else {
      var list = el('ul', 'check-list');
      checks.forEach(function (check) {
        if (!check || typeof check !== 'object') return;
        var item = el('li', 'check-item');
        var info = isText(check.status) ? checkInfo(check.status) : null;
        if (info) item.className += ' is-' + info.tone;
        var row = el('div', 'check-row');
        var label = isText(check.key) ? (LABELS[check.key] || check.key) : 'Checklist item';
        row.appendChild(el('span', 'check-label', label));
        if (info) {
          row.appendChild(el('span', 'badge is-' + info.tone, info.label));
        } else if (isText(check.status)) {
          row.appendChild(el('span', 'badge', check.status));
        }
        item.appendChild(row);
        if (isText(check.next_action)) {
          item.appendChild(el('p', 'next-action', check.next_action));
        }
        list.appendChild(item);
      });
      app.appendChild(list);
    }

    if (isText(data.limitations)) {
      app.appendChild(el('p', 'footnote', data.limitations));
    }
    app.appendChild(discussButton());
  };

  window.__artispreneurShowFallback = renderFallback;
})();
</script>
<script>
${BRIDGE_SCRIPT}
</script>
</body>
</html>`;
