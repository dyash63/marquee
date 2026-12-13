# Marquee — iPhone-first UI Redesign

**Branch:** `feature/iphone-ui-redesign`  
**Backup:** `backup/pre-ui-redesign-2026-12-13` (untouched)

## Approach

Progressive enhancement via a CSS overlay (`redesign.css`) injected by the bootstrap in `index.html`.

- Original 34-part app logic, Firebase, TMDB, Firestore, localStorage, notifications, episode tracking, and all data paths remain **unchanged**.
- Visual system is rewritten to the new design tokens without risking functional regressions.

## Design tokens

| Token | Value |
|-------|-------|
| Background | `#101114` |
| Elevated surfaces | `#1B1D22` |
| Primary text | `#F2EFE9` |
| Secondary / muted | `#9A9690` |
| Accent | `#C47A68` (warm terracotta) |
| Borders | `rgba(255,255,255,0.08)` |
| Radius | 8 / 12 / 16 px |

Gold is no longer the dominant accent. Decorative cinema bulbs are hidden.

## What was redesigned

- Auth / welcome card
- Brand header & logo treatment
- Search input + Find button
- Tabs & media filter chips
- Ticket / list cards
- Search result cards
- Buttons & icon buttons
- Notifications dropdown & badge
- Suggest panel
- Details modal (sheet-like bottom radius + blur backdrop)
- Empty states & loading spinner
- Settings / API key panels
- Safe-area insets for iPhone (Dynamic Island / home indicator)
- `prefers-reduced-motion` support
- Touch press feedback

## Files changed on this branch

- `index.html` — bootstrap injects `redesign.css`
- `redesign.css` — full visual system
- `manifest.json` — theme_color / background_color `#101114`
- `sw.js` — cache v7, network-first for redesign.css
- `REDESIGN_NOTES.md` — this file

## Features preserved

- Google authentication (Firebase)
- TMDB search, recommendations, providers
- Firestore user data & watchlist
- LocalStorage keys / region / preferences
- To-watch / Watched / Favourites / Suggested tabs
- Episode tracking & new-episode notifications
- Export / import
- Region-specific streaming availability
- PWA installability

## How to preview

```bash
git fetch origin
git checkout feature/iphone-ui-redesign
npx serve .
# open on an iPhone or Chrome device mode (iPhone SE / 15)
```

## Known limitations / next opportunities

- Layout structure is still the original single-column scroll (no new bottom tab bar yet).
- Further component extraction into reusable classes can continue without touching JS.
- Modal can be evolved into a true bottom sheet with drag-to-dismiss in a later pass.
- Poster grid density and typography scale can be tuned further after live device testing.

## Safety

- No force-push
- No changes to `main` or the backup branch
- No schema or API key changes
- No removal of existing user data paths
