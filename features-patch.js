// Marquee features patch: better search + sort, Currently watching, notes + personal rating
// Applied after MarqueeEpisodePatch. Must not remove existing behavior.
window.MarqueeFeaturesPatch = function (html) {
  // ---------- 1) State fields ----------
  html = html.replace(
    "modalId: null, tagFilter: '', recentViews: [], kbIndex: -1",
    "modalId: null, tagFilter: '', recentViews: [], kbIndex: -1, listSort: 'relevance', progressFilter: 'all'"
  );

  // ---------- 2) Watching tab in HTML ----------
  html = html.replace(
    '<button class="tab-btn" data-tab="watched" id="tab-watched">Watched</button>',
    '<button class="tab-btn" data-tab="watching" id="tab-watching">Watching</button>\n      <button class="tab-btn" data-tab="watched" id="tab-watched">Watched</button>'
  );

  // ---------- 3) Sort + progress filter controls next to list search ----------
  html = html.replace(
    '<div class="list-search-row" id="list-search-row">\n      <div class="list-search-share-flex">\n        <input type="text" id="list-search" placeholder="Search your list…" autocomplete="off" />\n        <button type="button" class="icon-btn share-btn" id="share-list-btn" title="Share this list as an image">📤 Share</button>\n      </div>\n    </div>',
    '<div class="list-search-row" id="list-search-row">\n      <div class="list-search-share-flex">\n        <input type="text" id="list-search" placeholder="Search title, genre, cast, platform…" autocomplete="off" />\n        <button type="button" class="icon-btn share-btn" id="share-list-btn" title="Share this list as an image">📤 Share</button>\n      </div>\n      <div class="list-tools-row" id="list-tools-row">\n        <label class="list-tool">\n          <span class="list-tool-label">Sort</span>\n          <select id="list-sort" aria-label="Sort list">\n            <option value="relevance">Relevance</option>\n            <option value="title">Title A–Z</option>\n            <option value="year-desc">Year (new)</option>\n            <option value="year-asc">Year (old)</option>\n            <option value="rating">IMDb rating</option>\n            <option value="added">Date added</option>\n            <option value="progress">Progress</option>\n          </select>\n        </label>\n        <label class="list-tool">\n          <span class="list-tool-label">Show</span>\n          <select id="progress-filter" aria-label="Progress filter">\n            <option value="all">All</option>\n            <option value="inprogress">In progress</option>\n            <option value="notstarted">Not started</option>\n          </select>\n        </label>\n      </div>\n    </div>'
  );

  // ---------- 4) Better search: expand scoreMovieAgainstQuery ----------
  var oldScore = `  function scoreMovieAgainstQuery(m, tokens) {
    if (!tokens.length) return { score: 1, matched: true };
    const title = (m.title || '').toLowerCase();
    const summary = (m.summary || '').toLowerCase();
    const genres = (m.genres || []).map(g => String(g).toLowerCase()).join(' ');
    let score = 0;
    let any = false;
    for (const t of tokens) {
      let best = 0;
      if (title === t) best = 100;
      else if (title.startsWith(t)) best = 80;
      else if (title.includes(t)) best = 60;
      else if (fuzzyTokenMatch(title, t)) best = 40;
      if (fuzzyTokenMatch(genres, t)) best = Math.max(best, 35);
      if (fuzzyTokenMatch(summary, t)) best = Math.max(best, 20);
      if (best > 0) { any = true; score += best; }
    }
    if (any && tokens.every(t => fuzzyTokenMatch(title, t) || fuzzyTokenMatch(summary, t) || fuzzyTokenMatch(genres, t))) {
      score += 15;
    }
    return { score, matched: any };
  }`;

  var newScore = `  function scoreMovieAgainstQuery(m, tokens) {
    if (!tokens.length) return { score: 1, matched: true };
    const title = (m.title || '').toLowerCase();
    const summary = (m.summary || '').toLowerCase();
    const genres = (m.genres || []).map(g => String(g).toLowerCase()).join(' ');
    const cast = (m.cast || []).map(function (n) { return String(n).toLowerCase(); }).join(' ');
    const platforms = (m.platforms || []).map(function (p) { return String(p.name || '').toLowerCase(); }).join(' ');
    const year = String(m.year || '');
    const notes = String(m.notes || '').toLowerCase();
    let score = 0;
    let any = false;
    for (const t of tokens) {
      let best = 0;
      if (title === t) best = 100;
      else if (title.startsWith(t)) best = 80;
      else if (title.includes(t)) best = 60;
      else if (fuzzyTokenMatch(title, t)) best = 40;
      if (fuzzyTokenMatch(genres, t)) best = Math.max(best, 35);
      if (fuzzyTokenMatch(cast, t)) best = Math.max(best, 45);
      if (fuzzyTokenMatch(platforms, t)) best = Math.max(best, 30);
      if (year && year.indexOf(t) === 0) best = Math.max(best, 25);
      if (fuzzyTokenMatch(summary, t)) best = Math.max(best, 20);
      if (fuzzyTokenMatch(notes, t)) best = Math.max(best, 18);
      if (best > 0) { any = true; score += best; }
    }
    if (any && tokens.every(t => fuzzyTokenMatch(title, t) || fuzzyTokenMatch(summary, t) || fuzzyTokenMatch(genres, t) || fuzzyTokenMatch(cast, t) || fuzzyTokenMatch(platforms, t) || (year && year.indexOf(t) === 0) || fuzzyTokenMatch(notes, t))) {
      score += 15;
    }
    return { score, matched: any };
  }`;

  if (html.indexOf(oldScore) !== -1) html = html.split(oldScore).join(newScore);

  // ---------- 5) Helpers ----------
  var helpers = `\n  function seriesProgressRatio(m) {\n    if (!m || m.mediaType !== 'series') return -1;\n    var total = 0;\n    if (m.seasonDetails && m.seasonDetails.seasons && m.seasonDetails.seasons.length) {\n      total = m.seasonDetails.seasons.reduce(function (s, x) { return s + (x.episodes || 0); }, 0);\n    }\n    if (!total) return -1;\n    var watched = 0;\n    if (m.watchedEpisodes) {\n      Object.keys(m.watchedEpisodes).forEach(function (k) {\n        if (Array.isArray(m.watchedEpisodes[k])) watched += m.watchedEpisodes[k].length;\n      });\n    }\n    if (watched > total) watched = total;\n    return watched / total;\n  }\n  function isSeriesInProgress(m) {\n    if (!m || m.mediaType !== 'series') return false;\n    var r = seriesProgressRatio(m);\n    if (r < 0) {\n      if (!m.watchedEpisodes) return false;\n      return Object.keys(m.watchedEpisodes).some(function (k) {\n        return Array.isArray(m.watchedEpisodes[k]) && m.watchedEpisodes[k].length > 0;\n      });\n    }\n    return r > 0 && r < 1;\n  }\n  function isSeriesNotStarted(m) {\n    if (!m || m.mediaType !== 'series') return true;\n    if (!m.watchedEpisodes) return true;\n    return !Object.keys(m.watchedEpisodes).some(function (k) {\n      return Array.isArray(m.watchedEpisodes[k]) && m.watchedEpisodes[k].length > 0;\n    });\n  }\n  function personalStarsHtml(rating, interactive, movieId) {\n    var r = Number(rating) || 0;\n    var html = '<div class="personal-stars' + (interactive ? ' interactive' : '') + '"' + (movieId ? ' data-id="' + movieId + '"' : '') + '>';\n    for (var i = 1; i <= 5; i++) {\n      if (interactive) {\n        html += '<button type="button" class="star-btn' + (i <= r ? ' on' : '') + '" data-action="set-rating" data-id="' + movieId + '" data-rating="' + i + '" aria-label="' + i + ' star' + (i > 1 ? 's' : '') + '">★</button>';\n      } else {\n        html += '<span class="star' + (i <= r ? ' on' : '') + '">★</span>';\n      }\n    }\n    html += '</div>';\n    return html;\n  }\n  function applyListSort(scored) {\n    var mode = state.listSort || 'relevance';\n    function titleOf(x) { return String(x.m.title || '').toLowerCase(); }\n    function yearOf(x) { var y = parseInt(x.m.year, 10); return isNaN(y) ? 0 : y; }\n    function ratingOf(x) { var r = parseFloat(x.m.imdbRating); return isNaN(r) ? -1 : r; }\n    function addedOf(x) { return x.m.addedAt ? Date.parse(x.m.addedAt) || 0 : 0; }\n    function progOf(x) { var r = seriesProgressRatio(x.m); return r < 0 ? -1 : r; }\n    if (mode === 'title') {\n      scored.sort(function (a, b) { return titleOf(a).localeCompare(titleOf(b)) || b.score - a.score; });\n    } else if (mode === 'year-desc') {\n      scored.sort(function (a, b) { return yearOf(b) - yearOf(a) || titleOf(a).localeCompare(titleOf(b)); });\n    } else if (mode === 'year-asc') {\n      scored.sort(function (a, b) { return yearOf(a) - yearOf(b) || titleOf(a).localeCompare(titleOf(b)); });\n    } else if (mode === 'rating') {\n      scored.sort(function (a, b) { return ratingOf(b) - ratingOf(a) || titleOf(a).localeCompare(titleOf(b)); });\n    } else if (mode === 'added') {\n      scored.sort(function (a, b) { return addedOf(b) - addedOf(a) || titleOf(a).localeCompare(titleOf(b)); });\n    } else if (mode === 'progress') {\n      scored.sort(function (a, b) { return progOf(b) - progOf(a) || titleOf(a).localeCompare(titleOf(b)); });\n    } else {\n      scored.sort(function (a, b) { return b.score - a.score || titleOf(a).localeCompare(titleOf(b)); });\n    }\n    return scored;\n  }\n`;

  if (html.indexOf('function renderList() {') !== -1) {
    html = html.replace('function renderList() {', helpers + '\n  function renderList() {');
  }

  // ---------- 6) renderList patches ----------
  html = html.replace(
    "if (tag) pool = pool.filter(m => (m.genres || []).some(g => String(g).toLowerCase() === tag));\n    const scored = pool.map(m => {",
    "if (tag) pool = pool.filter(m => (m.genres || []).some(g => String(g).toLowerCase() === tag));\n    if (state.progressFilter === 'inprogress') pool = pool.filter(function (m) { return isSeriesInProgress(m); });\n    if (state.progressFilter === 'notstarted') pool = pool.filter(function (m) { return m.mediaType !== 'series' || isSeriesNotStarted(m); });\n    const scored = pool.map(m => {"
  );

  html = html.replace(
    "scored.sort((a, b) => b.score - a.score || String(a.m.title||'').localeCompare(String(b.m.title||'')));\n    const items = scored.map(x => x.m);",
    "applyListSort(scored);\n    const items = scored.map(x => x.m);"
  );

  html = html.replace(
    "listEl.innerHTML = state.activeTab === 'towatch'\n        ? '<div class=\"empty-state\">Your marquee is empty.<br/>Search above to add ' + filterWord + '.</div>'\n        : '<div class=\"empty-state\">Nothing watched yet.<br/>Once you finish one, mark it here.</div>';",
    "if (state.activeTab === 'towatch') listEl.innerHTML = '<div class=\"empty-state\">Your marquee is empty.<br/>Search above to add ' + filterWord + '.</div>';\n      else if (state.activeTab === 'watching') listEl.innerHTML = '<div class=\"empty-state\">Nothing in progress.<br/>Move a series here while you\\'re watching it.</div>';\n      else listEl.innerHTML = '<div class=\"empty-state\">Nothing watched yet.<br/>Once you finish one, mark it here.</div>';"
  );

  var oldActions = "const statusLabel = m.status === 'towatch' ? 'Mark watched' : 'To watch';\n      const comingSoon = (typeof releaseInfoHtml === 'function') ? releaseInfoHtml(m) : '';\n      const actions = '<button class=\"icon-btn' + favClass + '\" data-action=\"favourite\" data-id=\"' + m.id + '\" title=\"Toggle favourite\">' + favIcon + '</button>'\n        + '<button class=\"icon-btn\" data-action=\"' + (m.status === 'towatch' ? 'watched' : 'towatch') + '\" data-id=\"' + m.id + '\">' + statusLabel + '</button>'\n        + '<button class=\"icon-btn\" data-action=\"remove\" data-id=\"' + m.id + '\">Remove</button>'\n        + '<button class=\"icon-btn\" data-action=\"share\" data-id=\"' + m.id + '\" title=\"Share as image\">📤</button>';";

  var newActions = "let statusBtns = '';\n      if (m.status === 'towatch') {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"watching\" data-id=\"' + m.id + '\">Watching</button>'\n          + '<button class=\"icon-btn\" data-action=\"watched\" data-id=\"' + m.id + '\">Mark watched</button>';\n      } else if (m.status === 'watching') {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"towatch\" data-id=\"' + m.id + '\">To watch</button>'\n          + '<button class=\"icon-btn\" data-action=\"watched\" data-id=\"' + m.id + '\">Mark watched</button>';\n      } else {\n        statusBtns = '<button class=\"icon-btn\" data-action=\"towatch\" data-id=\"' + m.id + '\">To watch</button>';\n      }\n      const starsInline = m.personalRating ? personalStarsHtml(m.personalRating, false) : '';\n      const comingSoon = (typeof releaseInfoHtml === 'function') ? releaseInfoHtml(m) : '';\n      const actions = '<button class=\"icon-btn' + favClass + '\" data-action=\"favourite\" data-id=\"' + m.id + '\" title=\"Toggle favourite\">' + favIcon + '</button>'\n        + statusBtns\n        + '<button class=\"icon-btn\" data-action=\"remove\" data-id=\"' + m.id + '\">Remove</button>'\n        + '<button class=\"icon-btn\" data-action=\"share\" data-id=\"' + m.id + '\" title=\"Share as image\">📤</button>';";

  if (html.indexOf("const statusLabel = m.status === 'towatch' ? 'Mark watched' : 'To watch';") !== -1) {
    html = html.replace(oldActions, newActions);
  }

  html = html.replace(
    "genresHtml + comingSoonHtml + (typeof seriesProgressHtml === 'function' ? seriesProgressHtml(m) : '') + pills",
    "genresHtml + (m.personalRating ? personalStarsHtml(m.personalRating, false) : '') + comingSoonHtml + (typeof seriesProgressHtml === 'function' ? seriesProgressHtml(m) : '') + pills"
  );
  html = html.replace(
    "genresHtml + comingSoonHtml + pills",
    "genresHtml + (m.personalRating ? personalStarsHtml(m.personalRating, false) : '') + comingSoonHtml + (typeof seriesProgressHtml === 'function' ? seriesProgressHtml(m) : '') + pills"
  );

  // ---------- 7) renderTabs ----------
  html = html.replace(
    "  function renderTabs() {\n    tabToWatch.textContent = 'To watch (' + state.movies.filter(m => m.status === 'towatch').length + ')';\n    tabWatched.textContent = 'Watched (' + state.movies.filter(m => m.status === 'watched').length + ')';\n    tabToWatch.classList.toggle('active', state.activeTab === 'towatch');\n    tabWatched.classList.toggle('active', state.activeTab === 'watched');",
    "  function renderTabs() {\n    tabToWatch.textContent = 'To watch (' + state.movies.filter(m => m.status === 'towatch').length + ')';\n    var tabWatching = document.getElementById('tab-watching');\n    if (tabWatching) tabWatching.textContent = 'Watching (' + state.movies.filter(m => m.status === 'watching').length + ')';\n    tabWatched.textContent = 'Watched (' + state.movies.filter(m => m.status === 'watched').length + ')';\n    tabToWatch.classList.toggle('active', state.activeTab === 'towatch');\n    if (tabWatching) tabWatching.classList.toggle('active', state.activeTab === 'watching');\n    tabWatched.classList.toggle('active', state.activeTab === 'watched');"
  );

  // ---------- 8) Tab click ----------
  html = html.replace(
    "  tabToWatch.addEventListener('click', () => { state.activeTab = 'towatch'; renderTabs(); renderList(); });\n  tabWatched.addEventListener('click', () => { state.activeTab = 'watched'; renderTabs(); renderList(); });",
    "  tabToWatch.addEventListener('click', () => { state.activeTab = 'towatch'; renderTabs(); renderList(); });\n  (function () { var tw = document.getElementById('tab-watching'); if (tw) tw.addEventListener('click', function () { state.activeTab = 'watching'; renderTabs(); renderList(); }); })();\n  tabWatched.addEventListener('click', () => { state.activeTab = 'watched'; renderTabs(); renderList(); });"
  );

  // ---------- 9) List actions ----------
  html = html.replace(
    "    if (action === 'watched') movie.status = 'watched';\n    if (action === 'towatch') movie.status = 'towatch';\n    if (action === 'favourite') movie.favourite = !movie.favourite;",
    "    if (action === 'watched') movie.status = 'watched';\n    if (action === 'towatch') movie.status = 'towatch';\n    if (action === 'watching') movie.status = 'watching';\n    if (action === 'favourite') movie.favourite = !movie.favourite;\n    if (action === 'set-rating') {\n      var rating = Number(btn.getAttribute('data-rating')) || 0;\n      movie.personalRating = (movie.personalRating === rating) ? 0 : rating;\n      saveToFirestore(); renderList();\n      if (state.modalId === id) openModal(id);\n      return;\n    };"
  );

  // ---------- 10) Modal actions ----------
  html = html.replace(
    "        if (action === 'watched') movie.status = 'watched';\n        if (action === 'towatch') movie.status = 'towatch';\n        if (action === 'favourite') movie.favourite = !movie.favourite;",
    "        if (action === 'watched') movie.status = 'watched';\n        if (action === 'towatch') movie.status = 'towatch';\n        if (action === 'watching') movie.status = 'watching';\n        if (action === 'favourite') movie.favourite = !movie.favourite;\n        if (action === 'set-rating') {\n          var rt = Number(btn.getAttribute('data-rating')) || 0;\n          movie.personalRating = (movie.personalRating === rt) ? 0 : rt;\n          saveToFirestore(); openModal(id); return;\n        }"
  );
  html = html.replace(
    "        if (action === 'watched') movie.status = 'watched';\n        if (action === 'towatch') movie.status = 'towatch';\n        if (action === 'favourite') movie.favourite = !movie.favourite;\n        if (action === 'expand-season') {",
    "        if (action === 'watched') movie.status = 'watched';\n        if (action === 'towatch') movie.status = 'towatch';\n        if (action === 'watching') movie.status = 'watching';\n        if (action === 'favourite') movie.favourite = !movie.favourite;\n        if (action === 'set-rating') {\n          var rt = Number(btn.getAttribute('data-rating')) || 0;\n          movie.personalRating = (movie.personalRating === rt) ? 0 : rt;\n          saveToFirestore(); openModal(id); return;\n        }\n        if (action === 'expand-season') {"
  );

  // ---------- 11) Modal status buttons + notes/rating ----------
  var oldModalBtns = "    if (movie.status === 'towatch') actions.appendChild(makeBtn('Mark watched', 'watched', true));\n    else actions.appendChild(makeBtn('Move to watchlist', 'towatch', false));\n    const favLabel = movie.favourite ? '★ Favourite' : '☆ Favourite';\n    actions.appendChild(makeBtn(favLabel, 'favourite', !!movie.favourite));\n    actions.appendChild(makeBtn('Share', 'share', false));\n    actions.appendChild(makeBtn('Remove', 'remove', false));\n    bodyEl.appendChild(actions);";

  var newModalBtns = "    if (movie.status !== 'watched') actions.appendChild(makeBtn('Mark watched', 'watched', movie.status === 'watching'));\n    if (movie.status !== 'watching') actions.appendChild(makeBtn('Currently watching', 'watching', false));\n    if (movie.status !== 'towatch') actions.appendChild(makeBtn('To watch', 'towatch', false));\n    const favLabel = movie.favourite ? '★ Favourite' : '☆ Favourite';\n    actions.appendChild(makeBtn(favLabel, 'favourite', !!movie.favourite));\n    actions.appendChild(makeBtn('Share', 'share', false));\n    actions.appendChild(makeBtn('Remove', 'remove', false));\n    bodyEl.appendChild(actions);\n\n    var notesWrap = document.createElement('div');\n    notesWrap.className = 'notes-rating-panel';\n    var rateLabel = document.createElement('p');\n    rateLabel.className = 'notes-label';\n    rateLabel.textContent = 'Your rating';\n    notesWrap.appendChild(rateLabel);\n    var starsDiv = document.createElement('div');\n    starsDiv.innerHTML = personalStarsHtml(movie.personalRating || 0, true, movie.id);\n    notesWrap.appendChild(starsDiv.firstChild);\n    var notesLabel = document.createElement('p');\n    notesLabel.className = 'notes-label';\n    notesLabel.textContent = 'Notes';\n    notesWrap.appendChild(notesLabel);\n    var ta = document.createElement('textarea');\n    ta.className = 'notes-input';\n    ta.rows = 3;\n    ta.placeholder = 'Thoughts, spoilers to avoid, where you left off…';\n    ta.value = movie.notes || '';\n    ta.setAttribute('data-id', movie.id);\n    var notesTimer = null;\n    ta.addEventListener('input', function () {\n      var mid = ta.getAttribute('data-id');\n      var mv = state.movies.find(function (x) { return x.id === mid; });\n      if (!mv) return;\n      mv.notes = ta.value;\n      clearTimeout(notesTimer);\n      notesTimer = setTimeout(function () { saveToFirestore(); }, 400);\n    });\n    notesWrap.appendChild(ta);\n    bodyEl.appendChild(notesWrap);";

  if (html.indexOf(oldModalBtns) !== -1) {
    html = html.split(oldModalBtns).join(newModalBtns);
  }

  // ---------- 12) Wire sort + filter ----------
  html = html.replace(
    "  document.getElementById('list-search').addEventListener('input', (e) => {\n    state.listSearchQuery = e.target.value;",
    "  (function wireListTools() {\n    var sortEl = document.getElementById('list-sort');\n    var progEl = document.getElementById('progress-filter');\n    if (sortEl) {\n      sortEl.value = state.listSort || 'relevance';\n      sortEl.addEventListener('change', function () {\n        state.listSort = sortEl.value || 'relevance';\n        state.kbIndex = 0;\n        renderList();\n      });\n    }\n    if (progEl) {\n      progEl.value = state.progressFilter || 'all';\n      progEl.addEventListener('change', function () {\n        state.progressFilter = progEl.value || 'all';\n        state.kbIndex = 0;\n        renderList();\n      });\n    }\n  })();\n  document.getElementById('list-search').addEventListener('input', (e) => {\n    state.listSearchQuery = e.target.value;"
  );

  return html;
};
