// UI fixes: status buttons, focus ring, move Suggested out of tab bar
window.MarqueeUiFixPatch = function (html) {
  // 1) Fix always-on keyboard focus ring on first ticket
  html = html.replace(
    "state.kbIndex = items.length ? Math.min(Math.max(state.kbIndex, 0), items.length - 1) : -1;",
    "if (!items.length) state.kbIndex = -1; else if (state.kbIndex >= items.length) state.kbIndex = items.length - 1;"
  );

  // 2) Replace cluttered dual status buttons with simpler ones
  var cluttered = "let statusBtns = '';\n      if (m.status === 'towatch') {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"watching\" data-id=\"' + m.id + '\">Watching</button>'\n          + '<button class=\"icon-btn\" data-action=\"watched\" data-id=\"' + m.id + '\">Mark watched</button>';\n      } else if (m.status === 'watching') {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"towatch\" data-id=\"' + m.id + '\">To watch</button>'\n          + '<button class=\"icon-btn\" data-action=\"watched\" data-id=\"' + m.id + '\">Mark watched</button>';\n      } else {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"towatch\" data-id=\"' + m.id + '\">To watch</button>';\n      }";

  var clean = "let statusBtns = '';\n      if (m.status === 'watched') {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"towatch\" data-id=\"' + m.id + '\">To watch</button>';\n      } else if (m.status === 'watching') {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"watched\" data-id=\"' + m.id + '\">Mark watched</button>';\n      } else {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"watched\" data-id=\"' + m.id + '\">Mark watched</button>';\n        if (m.mediaType === 'series') {\n          statusBtns = '<button class=\"icon-btn\" data-action=\"watching\" data-id=\"' + m.id + '\">Watching</button>' + statusBtns;\n        }\n      }";

  if (html.indexOf(cluttered) !== -1) {
    html = html.split(cluttered).join(clean);
  }

  // 3) When sort/filter changes, don't force kbIndex to 0 (yellow ring)
  html = html.replace(
    "state.listSort = sortEl.value || 'relevance';\n        state.kbIndex = 0;\n        renderList();",
    "state.listSort = sortEl.value || 'relevance';\n        state.kbIndex = -1;\n        renderList();"
  );
  html = html.replace(
    "state.progressFilter = progEl.value || 'all';\n        state.kbIndex = 0;\n        renderList();",
    "state.progressFilter = progEl.value || 'all';\n        state.kbIndex = -1;\n        renderList();"
  );

  // 4) Remove Suggested from the tab bar
  html = html.replace(
    '<button class="tab-btn" data-tab="suggested" id="tab-suggested">Suggested</button>',
    '<!-- Suggested moved out of tab bar -->'
  );

  // 5) Show suggestions on To watch only
  html = html.replace(
    "if (state.activeTab !== 'suggested') return;",
    "if (state.activeTab !== 'towatch') { panel.style.display = 'none'; return; }"
  );

  // 6) renderTabs: show panel on towatch, never as a tab
  var oldTabsSuggest = "tabSuggested.classList.toggle('active', state.activeTab === 'suggested');\n    const isSuggested = state.activeTab === 'suggested';\n    mediaFilterEl.style.display = isSuggested ? 'none' : 'flex';\n    listSearchRowEl.style.display = isSuggested ? 'none' : 'block';\n    listEl.style.display = isSuggested ? 'none' : 'flex';\n    suggestPanelEl.style.display = isSuggested ? 'block' : 'none';\n    if (isSuggested) {\n      const libraryCount = state.movies.filter(m => m.tmdbId).length;\n      if (state.apiKey && libraryCount >= MIN_LIBRARY_FOR_SUGGESTIONS && state.suggestState === 'idle' && !state.suggestions.length) {\n        generateSuggestions();\n      } else {\n        renderSuggestPanel();\n      }\n    }";

  var newTabsSuggest = "if (state.activeTab === 'suggested') state.activeTab = 'towatch';\n    mediaFilterEl.style.display = 'flex';\n    listSearchRowEl.style.display = 'block';\n    listEl.style.display = 'flex';\n    if (suggestPanelEl) suggestPanelEl.style.display = (state.activeTab === 'towatch') ? 'block' : 'none';\n    if (state.activeTab === 'towatch') {\n      const libraryCount = state.movies.filter(m => m.tmdbId).length;\n      if (state.apiKey && libraryCount >= MIN_LIBRARY_FOR_SUGGESTIONS && state.suggestState === 'idle' && !state.suggestions.length) {\n        generateSuggestions();\n      } else {\n        renderSuggestPanel();\n      }\n    }";

  if (html.indexOf(oldTabsSuggest) !== -1) {
    html = html.split(oldTabsSuggest).join(newTabsSuggest);
  } else {
    html = html.replace(
      "tabSuggested.classList.toggle('active', state.activeTab === 'suggested');",
      "/* suggested tab removed */"
    );
    html = html.replace(
      "const isSuggested = state.activeTab === 'suggested';\n    mediaFilterEl.style.display = isSuggested ? 'none' : 'flex';\n    listSearchRowEl.style.display = isSuggested ? 'none' : 'block';\n    listEl.style.display = isSuggested ? 'none' : 'flex';\n    suggestPanelEl.style.display = isSuggested ? 'block' : 'none';\n    if (isSuggested) {",
      "if (state.activeTab === 'suggested') state.activeTab = 'towatch';\n    mediaFilterEl.style.display = 'flex';\n    listSearchRowEl.style.display = 'block';\n    listEl.style.display = 'flex';\n    if (suggestPanelEl) suggestPanelEl.style.display = (state.activeTab === 'towatch') ? 'block' : 'none';\n    if (state.activeTab === 'towatch') {"
    );
  }

  // 7) Remove Suggested tab click handler
  html = html.replace(
    "tabSuggested.addEventListener('click', () => { state.activeTab = 'suggested'; renderTabs(); });",
    "/* suggested tab removed */"
  );

  // 8) Keyboard/search guards
  html = html.replace(
    "if (ls && state.activeTab !== 'suggested') { ls.focus(); ls.select(); }",
    "if (ls) { ls.focus(); ls.select(); }"
  );
  html = html.replace(
    "if (state.activeTab === 'suggested') return;\n    const tickets = listEl.querySelectorAll('.ticket');",
    "const tickets = listEl.querySelectorAll('.ticket');"
  );

  // 9) Tag chips / recent section guards
  html = html.replace(
    "if (state.activeTab === 'suggested') { el.style.display = 'none'; return; }",
    "if (false) { el.style.display = 'none'; return; }"
  );
  html = html.replace(
    "if (state.activeTab === 'suggested' || state.listSearchQuery.trim() || state.tagFilter) {",
    "if (state.listSearchQuery.trim() || state.tagFilter) {"
  );

  return html;
};
