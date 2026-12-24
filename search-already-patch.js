// Show "Already added" on search results when the title is already in the library
window.MarqueeSearchAlreadyPatch = function (html) {
  var helper = "  function findMovieInLibrary(r) {\n    if (!r) return null;\n    if (r.tmdbId != null && r.tmdbId !== '') {\n      var byId = state.movies.find(function (m) {\n        return m.tmdbId != null && String(m.tmdbId) === String(r.tmdbId)\n          && (m.mediaType || 'movie') === (r.mediaType || 'movie');\n      });\n      if (byId) return byId;\n    }\n    var t = String(r.title || '').toLowerCase();\n    var y = String(r.year || '');\n    return state.movies.find(function (m) {\n      return String(m.title || '').toLowerCase() === t && String(m.year || '') === y;\n    }) || null;\n  }\n  function libraryStatusLabel(status) {\n    if (status === 'watched') return 'Watched';\n    if (status === 'watching') return 'Watching';\n    if (status === 'towatch') return 'To watch';\n    return status || 'In list';\n  }\n";

  if (html.indexOf('function renderResult() {') !== -1) {
    html = html.replace('  function renderResult() {', helper + '\n  function renderResult() {');
  }

  var oldActions = "      resultArea.innerHTML =\n        '<div class=\"result-card\"><button class=\"dismiss\" id=\"dismiss-btn\" aria-label=\"Dismiss\">✕</button>' +\n        '<p class=\"result-title\">' + escapeHtml(r.title) + (r.year ? ' <span class=\"result-year\">(' + escapeHtml(r.year) + ')</span>' : '') + typeTagHtml(r.mediaType) + imdbBadgeHtml(r.imdbRating) + '</p>' +\n        resultGenresHtml +\n        posterLinkHtml + '<p class=\"result-summary\">' + escapeHtml(r.summary || '') + '</p>' + pillsHtml +\n        '<div class=\"result-actions\"><button class=\"btn filled\" id=\"add-towatch\">Add to watchlist</button><button class=\"btn\" id=\"add-watched\">Mark as watched</button></div></div>';\n      document.getElementById('dismiss-btn').addEventListener('click', () => { state.searchState = 'idle'; state.searchResult = null; renderResult(); });\n      document.getElementById('add-towatch').addEventListener('click', () => addResultToList('towatch'));\n      document.getElementById('add-watched').addEventListener('click', () => addResultToList('watched'));";

  var newActions = "      var existing = findMovieInLibrary(r);\n      var actionsHtml;\n      if (existing) {\n        actionsHtml = '<div class=\"result-actions\"><span class=\"already-added-badge\">Already added · ' + escapeHtml(libraryStatusLabel(existing.status)) + '</span>' +\n          (existing.favourite ? ' <span class=\"already-added-fav\">★ Favourite</span>' : '') +\n          '<button class=\"btn\" id=\"open-existing\">Open in list</button></div>';\n      } else {\n        actionsHtml = '<div class=\"result-actions\"><button class=\"btn filled\" id=\"add-towatch\">Add to watchlist</button><button class=\"btn\" id=\"add-watched\">Mark as watched</button></div>';\n      }\n      resultArea.innerHTML =\n        '<div class=\"result-card\"><button class=\"dismiss\" id=\"dismiss-btn\" aria-label=\"Dismiss\">✕</button>' +\n        '<p class=\"result-title\">' + escapeHtml(r.title) + (r.year ? ' <span class=\"result-year\">(' + escapeHtml(r.year) + ')</span>' : '') + typeTagHtml(r.mediaType) + imdbBadgeHtml(r.imdbRating) + '</p>' +\n        resultGenresHtml +\n        posterLinkHtml + '<p class=\"result-summary\">' + escapeHtml(r.summary || '') + '</p>' + pillsHtml +\n        actionsHtml + '</div>';\n      document.getElementById('dismiss-btn').addEventListener('click', () => { state.searchState = 'idle'; state.searchResult = null; renderResult(); });\n      if (existing) {\n        var openBtn = document.getElementById('open-existing');\n        if (openBtn) openBtn.addEventListener('click', function () {\n          state.searchState = 'idle'; state.searchResult = null; renderResult();\n          if (existing.status === 'watched' || existing.status === 'watching' || existing.status === 'towatch') state.activeTab = existing.status;\n          else state.activeTab = 'towatch';\n          renderTabs(); renderList();\n          if (typeof openModal === 'function') openModal(existing.id);\n        });\n      } else {\n        document.getElementById('add-towatch').addEventListener('click', () => addResultToList('towatch'));\n        document.getElementById('add-watched').addEventListener('click', () => addResultToList('watched'));\n      }";

  if (html.indexOf(oldActions) !== -1) {
    html = html.split(oldActions).join(newActions);
  }

  // Multi-match choices: badge when already in library
  var oldChoiceTitle = "(isPerson ? ' <span class=\"person-tag\">ACTOR</span>' : typeTagHtml(c.mediaType)) +";
  var newChoiceTitle = "(isPerson ? ' <span class=\"person-tag\">ACTOR</span>' : typeTagHtml(c.mediaType)) +" +
    "\n          (!isPerson && findMovieInLibrary(c) ? ' <span class=\"in-list-tag\">Already added</span>' : '') +";
  if (html.indexOf(oldChoiceTitle) !== -1) {
    html = html.replace(oldChoiceTitle, newChoiceTitle);
  }

  return html;
};
