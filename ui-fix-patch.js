// UI fixes: less cluttered status buttons + no default yellow border on first item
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

  return html;
};
