// Move "Suggested for you" into a bottom sheet opened from "✨ For you (N)"
window.MarqueeSuggestSheetPatch = function (html) {
  // ---- 1) For you button on the Availability row ----
  html = html.replace(
    '<input id="region-custom" class="region-custom" type="text" placeholder="ISO code e.g. DE" maxlength="2" style="display:none; width:90px;" />',
    '<input id="region-custom" class="region-custom" type="text" placeholder="ISO code e.g. DE" maxlength="2" style="display:none; width:90px;" />\n        <button type="button" class="for-you-btn" id="for-you-btn" hidden aria-haspopup="dialog" aria-controls="suggest-sheet">✨ For you</button>'
  );

  // ---- 2) Replace inline suggest-panel with bottom-sheet markup ----
  var oldPanel = '<div class="suggest-panel" id="suggest-panel" style="display:none;">\n      <div class="suggest-header" id="suggest-toggle">\n        <span class="suggest-title">Suggested for you<span class="suggest-count" id="suggest-count"></span></span>\n        <span class="suggest-header-actions">\n          <button type="button" class="icon-btn" id="suggest-refresh-btn">Refresh</button>\n        </span>\n      </div>\n      <div id="suggest-body"></div>\n    </div>';

  var newPanel = '<div class="suggest-sheet-backdrop" id="suggest-sheet-backdrop" hidden></div>\n    <div class="suggest-sheet" id="suggest-sheet" role="dialog" aria-modal="true" aria-labelledby="suggest-sheet-title" hidden>\n      <div class="suggest-sheet-handle" aria-hidden="true"></div>\n      <div class="suggest-sheet-header">\n        <h2 class="suggest-sheet-title" id="suggest-sheet-title">Suggested for you<span class="suggest-count" id="suggest-count"></span></h2>\n        <div class="suggest-sheet-header-actions">\n          <button type="button" class="icon-btn" id="suggest-refresh-btn">Refresh</button>\n          <button type="button" class="icon-btn suggest-sheet-close" id="suggest-sheet-close" aria-label="Close">✕</button>\n        </div>\n      </div>\n      <div class="suggest-sheet-body" id="suggest-body"></div>\n    </div>\n    <div id="suggest-panel" style="display:none" aria-hidden="true"></div>';

  if (html.indexOf(oldPanel) !== -1) {
    html = html.split(oldPanel).join(newPanel);
  }

  // ---- 3) Remove tab gates so panel content always renders ----
  html = html.replace(
    "if (state.activeTab !== 'suggested') return;\n    panel.style.display = 'block';\n    countEl.textContent = state.suggestions.length ? ' (' + state.suggestions.length + ')' : '';",
    "updateForYouButton();\n    if (!body) return;\n    if (countEl) countEl.textContent = state.suggestions.length ? ' (' + state.suggestions.length + ')' : '';"
  );
  html = html.replace(
    "if (state.activeTab !== 'towatch') { panel.style.display = 'none'; return; }\n    panel.style.display = 'block';\n    countEl.textContent = state.suggestions.length ? ' (' + state.suggestions.length + ')' : '';",
    "updateForYouButton();\n    if (!body) return;\n    if (countEl) countEl.textContent = state.suggestions.length ? ' (' + state.suggestions.length + ')' : '';"
  );
  html = html.replace(
    "if (state.activeTab !== 'towatch') { panel.style.display = 'none'; return; }",
    "updateForYouButton();\n    if (!body) return;"
  );
  html = html.replace(
    "if (!panel || !body) return;",
    "if (!body) return;"
  );

  // ---- 4) Sheet helpers injected before renderSuggestPanel ----
  var sheetHelpers = [
    "  var suggestSheetOpen = false;",
    "  var suggestSheetLastFocus = null;",
    "  var suggestSheetScrollY = 0;",
    "  function updateForYouButton() {",
    "    var btn = document.getElementById('for-you-btn');",
    "    if (!btn) return;",
    "    var n = (state.suggestions && state.suggestions.length) || 0;",
    "    var libraryCount = state.movies.filter(function (m) { return m.tmdbId; }).length;",
    "    var canShow = state.apiKey && libraryCount >= MIN_LIBRARY_FOR_SUGGESTIONS;",
    "    if (n > 0) {",
    "      btn.hidden = false;",
    "      btn.textContent = '✨ For you (' + n + ')';",
    "    } else if (state.suggestState === 'loading') {",
    "      btn.hidden = false;",
    "      btn.textContent = '✨ For you…';",
    "    } else if (canShow && state.suggestState === 'error') {",
    "      btn.hidden = false;",
    "      btn.textContent = '✨ For you';",
    "    } else {",
    "      btn.hidden = true;",
    "    }",
    "  }",
    "  function openSuggestSheet() {",
    "    var sheet = document.getElementById('suggest-sheet');",
    "    var backdrop = document.getElementById('suggest-sheet-backdrop');",
    "    if (!sheet || !backdrop) return;",
    "    suggestSheetLastFocus = document.activeElement;",
    "    suggestSheetScrollY = window.scrollY || window.pageYOffset || 0;",
    "    document.body.style.position = 'fixed';",
    "    document.body.style.top = '-' + suggestSheetScrollY + 'px';",
    "    document.body.style.left = '0';",
    "    document.body.style.right = '0';",
    "    document.body.style.width = '100%';",
    "    document.body.classList.add('suggest-sheet-open');",
    "    backdrop.hidden = false;",
    "    sheet.hidden = false;",
    "    requestAnimationFrame(function () {",
    "      backdrop.classList.add('open');",
    "      sheet.classList.add('open');",
    "    });",
    "    suggestSheetOpen = true;",
    "    try {",
    "      if (!history.state || !history.state.suggestSheet) {",
    "        history.pushState({ suggestSheet: true }, '', location.pathname + location.search + location.hash);",
    "      }",
    "    } catch (e) {}",
    "    renderSuggestPanel();",
    "    var closeBtn = document.getElementById('suggest-sheet-close');",
    "    if (closeBtn) closeBtn.focus();",
    "  }",
    "  function closeSuggestSheet(fromPopstate) {",
    "    if (!suggestSheetOpen) return;",
    "    var sheet = document.getElementById('suggest-sheet');",
    "    var backdrop = document.getElementById('suggest-sheet-backdrop');",
    "    if (sheet) sheet.classList.remove('open');",
    "    if (backdrop) backdrop.classList.remove('open');",
    "    suggestSheetOpen = false;",
    "    document.body.classList.remove('suggest-sheet-open');",
    "    document.body.style.position = '';",
    "    document.body.style.top = '';",
    "    document.body.style.left = '';",
    "    document.body.style.right = '';",
    "    document.body.style.width = '';",
    "    window.scrollTo(0, suggestSheetScrollY || 0);",
    "    setTimeout(function () {",
    "      if (sheet) sheet.hidden = true;",
    "      if (backdrop) backdrop.hidden = true;",
    "    }, 220);",
    "    if (!fromPopstate) {",
    "      try { if (history.state && history.state.suggestSheet) history.back(); } catch (e) {}",
    "    }",
    "    if (suggestSheetLastFocus && suggestSheetLastFocus.focus) {",
    "      try { suggestSheetLastFocus.focus(); } catch (e) {}",
    "    } else {",
    "      var btn = document.getElementById('for-you-btn');",
    "      if (btn && !btn.hidden) try { btn.focus(); } catch (e) {}",
    "    }",
    "  }",
    ""
  ].join('\n');

  if (html.indexOf('function renderSuggestPanel()') !== -1) {
    html = html.replace('  function renderSuggestPanel() {', sheetHelpers + '\n  function renderSuggestPanel() {');
  }

  // ---- 5) Wire UI near existing suggest listeners ----
  var oldWire = "  document.getElementById('suggest-refresh-btn').addEventListener('click', (e) => {\n    e.stopPropagation();\n    generateSuggestions();\n  });\n  document.getElementById('suggest-body').addEventListener('click', (e) => {\n    const addBtn = e.target.closest('[data-add]');\n    if (addBtn) { addSuggestionToWatchlist(addBtn.getAttribute('data-add')); return; }\n    const dismissBtn = e.target.closest('[data-dismiss]');\n    if (dismissBtn) { dismissSuggestion(dismissBtn.getAttribute('data-dismiss')); return; }";

  var newWire = [
    "  (function setupSuggestSheetUi() {",
    "    var forYouBtn = document.getElementById('for-you-btn');",
    "    if (forYouBtn) forYouBtn.addEventListener('click', function () { openSuggestSheet(); });",
    "    var closeBtn = document.getElementById('suggest-sheet-close');",
    "    if (closeBtn) closeBtn.addEventListener('click', function () { closeSuggestSheet(); });",
    "    var backdrop = document.getElementById('suggest-sheet-backdrop');",
    "    if (backdrop) backdrop.addEventListener('click', function () { closeSuggestSheet(); });",
    "    var sheet = document.getElementById('suggest-sheet');",
    "    if (sheet) {",
    "      var touchY0 = null;",
    "      sheet.addEventListener('touchstart', function (e) {",
    "        if (!e.touches || !e.touches.length) return;",
    "        var t = e.target;",
    "        if (t && (t.closest('.suggest-sheet-header') || t.closest('.suggest-sheet-handle'))) touchY0 = e.touches[0].clientY;",
    "        else touchY0 = null;",
    "      }, { passive: true });",
    "      sheet.addEventListener('touchmove', function (e) {",
    "        if (touchY0 == null || !e.touches || !e.touches.length) return;",
    "        var dy = e.touches[0].clientY - touchY0;",
    "        if (dy > 70) { touchY0 = null; closeSuggestSheet(); }",
    "      }, { passive: true });",
    "    }",
    "    document.addEventListener('keydown', function (e) {",
    "      if (!suggestSheetOpen) return;",
    "      if (e.key === 'Escape') { e.preventDefault(); closeSuggestSheet(); return; }",
    "      if (e.key !== 'Tab' || !sheet) return;",
    "      var focusables = sheet.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex=\"-1\"])');",
    "      focusables = Array.prototype.filter.call(focusables, function (el) { return !el.disabled && el.offsetParent !== null; });",
    "      if (!focusables.length) return;",
    "      var first = focusables[0];",
    "      var last = focusables[focusables.length - 1];",
    "      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }",
    "      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }",
    "    });",
    "    window.addEventListener('popstate', function () {",
    "      if (suggestSheetOpen) closeSuggestSheet(true);",
    "    });",
    "    var hint = document.getElementById('search-hint');",
    "    if (hint && window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches) {",
    "      hint.style.display = 'none';",
    "    }",
    "    updateForYouButton();",
    "  })();",
    "  document.getElementById('suggest-refresh-btn').addEventListener('click', (e) => {",
    "    e.stopPropagation();",
    "    generateSuggestions();",
    "  });",
    "  document.getElementById('suggest-body').addEventListener('click', (e) => {",
    "    const addBtn = e.target.closest('[data-add]');",
    "    if (addBtn) { addSuggestionToWatchlist(addBtn.getAttribute('data-add')); return; }",
    "    const dismissBtn = e.target.closest('[data-dismiss]');",
    "    if (dismissBtn) { dismissSuggestion(dismissBtn.getAttribute('data-dismiss')); return; }"
  ].join('\n');

  if (html.indexOf(oldWire) !== -1) {
    html = html.split(oldWire).join(newWire);
  }

  // ---- 6) Empty state keeps Refresh ----
  html = html.replace(
    "body.innerHTML = '<div class=\"suggest-empty\">No fresh suggestions right now — hit refresh to try again.</div>';",
    "body.innerHTML = '<div class=\"suggest-empty\">No fresh suggestions right now.<br/><button type=\"button\" class=\"icon-btn\" id=\"suggest-empty-refresh\" style=\"margin-top:12px\">Refresh</button></div>';\n      var er = document.getElementById('suggest-empty-refresh');\n      if (er) er.addEventListener('click', function () { generateSuggestions(); });"
  );

  // ---- 7) Never show inline panel from renderTabs ----
  html = html.replace(
    "if (suggestPanelEl) suggestPanelEl.style.display = (state.activeTab === 'towatch') ? 'block' : 'none';",
    "if (suggestPanelEl) suggestPanelEl.style.display = 'none';"
  );
  html = html.replace(
    "suggestPanelEl.style.display = isSuggested ? 'block' : 'none';",
    "if (suggestPanelEl) suggestPanelEl.style.display = 'none';"
  );

  return html;
};
