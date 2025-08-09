# sort-scanner (Crypto Table Sorter)

A simple Chrome extension (MV3 + crxjs) that enables sorting on a specific crypto table on supported pages. Nothing auto-runs; you control it from the popup via a toggle.

## What it does

- Injects a content script that can add sorting to a table found under:
  - Container: `#gracePeriodContent`
  - Table selector: `.crypto-table-responsive table`
  - Rows: `tr.grace-period-row`
- Adds clickable table headers with ▲/▼ indicators and sorts by:
  - Moneda (coin symbol)
  - En Top Desde (date with Spanish month abbreviations)
  - Precio Inicial (initial price)
  - Máx Subida % (percentage)
  - Precio actual USD (current price)
  - Tiempo (remaining time, e.g., "(14.5h restantes)")
- Toggle on/off from the popup; disabling cleans up styles and listeners.

## Prerequisites
- Node.js 18+ (recommended)
- npm 9+
- Google Chrome (or Chromium-based browser that supports MV3)

## Install dependencies
```
npm install
```

## Build (production-like)
```
npm run build
```
This generates the unpacked extension in `dist/` and a zip in `release/`.

## Load in Chrome
1. Open `chrome://extensions`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the `dist` folder from this project

## Use the extension
1. Click the Extensions puzzle icon in the toolbar
2. Pin "sort-scanner"
3. Navigate to a page that contains the target table structure (see "What it does" above)
4. Click the extension icon to open the popup
5. Toggle "Enable Crypto Table Sorter"
   - On supported pages, headers become clickable; click to sort, click again to reverse
   - Toggle off to remove indicators and listeners

## Faster iteration (dev loop)
- Optional: run Vite in dev mode for faster rebuilds
```
npm run dev
```
Then either:
- Rebuild with `npm run build` and click "Reload" on the extension in `chrome://extensions`, or
- If running dev, still click "Reload" on the extension after code changes, then refresh your test page

Note: The build + Load unpacked from `dist` workflow is the most predictable.

## How to verify it’s working
- Popup state:
  - On non-target pages, the popup shows "Unavailable on this page" and the toggle is disabled
  - On target pages, the toggle is enabled and the status reads "Enabled" or "Disabled"
- Sorting UI:
  - After enabling, click a column header; ▲/▼ appears
  - Clicking the same header toggles sort direction

## Troubleshooting
- Toggle shows "Unavailable on this page"
  - Ensure the page contains `#gracePeriodContent` and, within it, `.crypto-table-responsive table` with `thead th` and `tbody` rows (`.grace-period-row`)
  - The content script only matches `http://*/*` and `https://*/*`; it won’t run on `chrome://`, `file://`, or the Chrome Web Store
- "Content script not available" or no response from the page
  - Reload the page after loading/reloading the extension
  - Ensure "Allow extensions on this site" is enabled if Chrome shows a shield icon
- Inspect logs
  - Page logs: Right-click page → Inspect → Console (activation/sorting logs appear here)
  - Popup logs: `chrome://extensions` → locate the extension → "Inspect views: popup"
- Permissions
  - `tabs` permission is included so the popup can query the active tab; no extra host permissions beyond the content script match patterns are required
- Still stuck?
  - In `chrome://extensions`, click "Reload" on the extension and refresh your test page
  - Double-check you loaded the `dist` folder (not the project root)

## Project scripts
- `npm run dev` — start Vite dev server
- `npm run build` — build the extension, outputs to `dist/` and `release/`

## Tech stack
- Vite + crxjs (MV3 manifest)
- Vanilla JS popup and content scripts

## Notes
- Current local date/time (for reference when following steps): 2025-08-09 11:59
