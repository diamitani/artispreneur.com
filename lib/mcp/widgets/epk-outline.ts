/**
 * EPK-outline widget: review-only rendering of the get_epk_outline
 * structuredContent (see lib/mcp/public.ts outputSchema + epkOutline in
 * lib/mcp/public-outcomes.ts). Read-only: the only outbound interactions
 * are a fullscreen display-mode request and a "Discuss in chat" follow-up
 * message. All values are rendered with textContent, never interpolated
 * into markup.
 *
 * Facts-only: the tool returns an outline scaffold (section names, required
 * content labels, storyline beats, word targets, claim policy) — never
 * artist facts. This widget renders exactly those scaffold strings
 * verbatim. It never groups, renames, or fills them with invented bio,
 * release, press, contact, or link content. Empty arrays omit their
 * section entirely; a wholly empty result shows an honest empty state.
 *
 * Consumed fields: audience, label, ordered_sections, required_content,
 * cta, constraints, storyline_beats[] (beat, needs), bio_word_targets
 * (short, standard, long), claims_needing_sources, claim_policy,
 * scaffold_markdown, related_skills, next_step, plus the error envelope
 * (error) on failures.
 */
import { BRIDGE_SCRIPT, SHARED_CSS } from "./shared";

export const EPK_OUTLINE_WIDGET_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>EPK outline</title>
<style>${SHARED_CSS}</style>
</head>
<body>
<main class="widget" id="app">
<div class="pending">
<h1>EPK outline</h1>
<p>Loading your EPK outline. If this view stays empty, the same information is in the chat text.</p>
</div>
</main>
<script>
(function () {
  'use strict';

  var fullscreenButton = null;

  function isText(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function stringList(value) {
    if (!Array.isArray(value)) return [];
    return value.filter(isText);
  }

  function textList(app, title, items, ordered) {
    if (items.length === 0) return false;
    app.appendChild(el('h2', '', title));
    var list = el(ordered ? 'ol' : 'ul', 'plain-list');
    items.forEach(function (item) {
      list.appendChild(el('li', '', item));
    });
    app.appendChild(list);
    return true;
  }

  function discussButton() {
    var button = el('button', 'btn btn-primary', 'Discuss in chat');
    button.type = 'button';
    button.addEventListener('click', function () {
      var host = window.__artispreneur;
      var sent = false;
      if (host && typeof host.sendFollowUp === 'function') {
        sent = host.sendFollowUp('Help me fill in this EPK outline using only facts I supply, and mark anything missing for confirmation.');
      }
      if (!sent && !document.getElementById('followup-hint')) {
        var hint = el('p', 'hint', 'Continue in the chat below. This view is read-only.');
        hint.id = 'followup-hint';
        var wrap = button.parentNode;
        if (wrap) wrap.appendChild(hint);
      }
    });
    return button;
  }

  function syncFullscreenLabel() {
    if (!fullscreenButton) return;
    var host = window.__artispreneur;
    var mode = host && typeof host.displayMode === 'function' ? host.displayMode() : '';
    fullscreenButton.textContent = mode === 'fullscreen' ? 'Back to inline view' : 'View fullscreen';
  }

  window.__artispreneurOnDisplayMode = function (mode) {
    if (!fullscreenButton) return;
    fullscreenButton.textContent = mode === 'fullscreen' ? 'Back to inline view' : 'View fullscreen';
  };

  function actionsRow(withFullscreen) {
    var wrap = el('div', 'actions');
    if (withFullscreen) {
      fullscreenButton = el('button', 'btn', 'View fullscreen');
      fullscreenButton.type = 'button';
      fullscreenButton.addEventListener('click', function () {
        var host = window.__artispreneur;
        var mode = host && typeof host.displayMode === 'function' ? host.displayMode() : '';
        var target = mode === 'fullscreen' ? 'inline' : 'fullscreen';
        var ok = false;
        if (host && typeof host.requestDisplayMode === 'function') ok = host.requestDisplayMode(target);
        if (!ok) fullscreenButton.style.display = 'none';
      });
      wrap.appendChild(fullscreenButton);
      syncFullscreenLabel();
    }
    wrap.appendChild(discussButton());
    return wrap;
  }

  function renderFallback() {
    var app = document.getElementById('app');
    if (!app) return;
    app.textContent = '';
    app.appendChild(el('h1', '', 'EPK outline'));
    app.appendChild(el('p', '', 'The outline could not be loaded in this view. The same information is available in the chat text.'));
    app.appendChild(actionsRow(false));
  }

  window.__artispreneurRender = function (data) {
    var app = document.getElementById('app');
    if (!app) return;
    if (!data || typeof data !== 'object' || Array.isArray(data)) { renderFallback(); return; }
    app.textContent = '';

    if (isText(data.error)) {
      app.appendChild(el('h1', '', 'EPK outline'));
      var box = el('div', 'error-box');
      box.appendChild(el('p', '', data.error));
      box.appendChild(el('p', '', 'The same information is available in the chat text.'));
      app.appendChild(box);
      app.appendChild(actionsRow(false));
      return;
    }

    app.appendChild(el('h1', '', isText(data.label) ? data.label : 'EPK outline'));
    if (isText(data.audience)) {
      app.appendChild(el('p', 'muted', 'Audience: ' + data.audience));
    }
    app.appendChild(el('p', 'subtitle', 'Review only. Nothing here is saved, sent, or published.'));

    var renderedAny = false;
    renderedAny = textList(app, 'Outline', stringList(data.ordered_sections), true) || renderedAny;
    renderedAny = textList(app, 'Required content', stringList(data.required_content), false) || renderedAny;

    var beats = Array.isArray(data.storyline_beats) ? data.storyline_beats : [];
    var usableBeats = beats.filter(function (beat) {
      return beat && typeof beat === 'object' && (isText(beat.beat) || isText(beat.needs));
    });
    if (usableBeats.length > 0) {
      renderedAny = true;
      app.appendChild(el('h2', '', 'Storyline'));
      var beatList = el('ul', 'plain-list');
      usableBeats.forEach(function (beat) {
        var item = el('li', '');
        if (isText(beat.beat)) item.appendChild(el('strong', '', beat.beat));
        if (isText(beat.beat) && isText(beat.needs)) item.appendChild(document.createTextNode(' — '));
        if (isText(beat.needs)) item.appendChild(document.createTextNode(beat.needs));
        beatList.appendChild(item);
      });
      app.appendChild(beatList);
    }

    var targets = data.bio_word_targets;
    if (targets && typeof targets === 'object') {
      var entries = [
        { label: 'Short', value: targets.short },
        { label: 'Standard', value: targets.standard },
        { label: 'Long', value: targets.long }
      ].filter(function (entry) {
        return typeof entry.value === 'number' && isFinite(entry.value);
      });
      if (entries.length > 0) {
        renderedAny = true;
        app.appendChild(el('h2', '', 'Bio lengths'));
        var row = el('div', 'target-row');
        entries.forEach(function (entry) {
          var card = el('div', 'target');
          card.appendChild(el('div', 'target-value', String(entry.value) + ' words'));
          card.appendChild(el('div', 'target-label', entry.label));
          row.appendChild(card);
        });
        app.appendChild(row);
      }
    }

    renderedAny = textList(app, 'Claims that need sources', stringList(data.claims_needing_sources), false) || renderedAny;

    if (isText(data.claim_policy)) {
      renderedAny = true;
      app.appendChild(el('p', '', data.claim_policy));
    }

    if (isText(data.cta)) {
      renderedAny = true;
      app.appendChild(el('h2', '', 'Call to action'));
      app.appendChild(el('p', '', data.cta));
    }

    var skills = stringList(data.related_skills);
    if (skills.length > 0) {
      renderedAny = true;
      app.appendChild(el('h2', '', 'Related skills'));
      var chips = el('div', 'chip-row');
      skills.forEach(function (skill) {
        chips.appendChild(el('span', 'chip', skill));
      });
      app.appendChild(chips);
    }

    if (isText(data.constraints)) {
      renderedAny = true;
      app.appendChild(el('p', 'footnote', data.constraints));
    }

    if (isText(data.next_step)) {
      renderedAny = true;
      app.appendChild(el('p', 'footnote', data.next_step));
    }

    if (isText(data.scaffold_markdown)) {
      renderedAny = true;
      var details = el('details', 'scaffold');
      details.appendChild(el('summary', '', 'Fill-in scaffold'));
      var pre = el('pre', '', data.scaffold_markdown);
      details.appendChild(pre);
      app.appendChild(details);
    }

    if (!renderedAny) {
      app.appendChild(el('p', 'empty-note', 'No outline content was returned. The same information is in the chat text.'));
    }
    app.appendChild(actionsRow(true));
  };

  window.__artispreneurShowFallback = renderFallback;
})();
</script>
<script>
${BRIDGE_SCRIPT}
</script>
</body>
</html>`;
