# Sprixel: handoff notes (v1.52.2, 2026-12-28)

Read `instructions.md` (Chrome 76 rules, versioning, commit message format) and `CHANGELOG.md` first.

## Owner's workflow
- Repo: `Rxji1/drawinx`, branch `master`. Local folder: `/sdcard/sprixel` (Android shell). Hosting: render.com.
- Tests on a Chromebook (Chrome 76 is the target).
- Each release so far: readable source zip, minified zip (to deploy), single-file `.html`.
- Commit message: version, then one line per change.

## State: rolled back to 1.52.0 at the owner's request
- Rebuilt from the 1.50.0 source; 1.53.0 and 1.54.x are dropped.
- 1.52.0: desktop layout matches `Canvas_first__slim_timeline.png` (`js/float.js`); layer lock blocks more edits.
- OPEN BUG: on the owner's Chrome 76, 1.54.0 showed bare old controls and no canvas. Cause unknown; may also affect this version. Get the console errors first.

## Recently added files (load order matters; all listed in `index.html` and `sw.js`)
- `js/config.js`: app name and site URL (kept unminified)
- `js/extras.js`: wrap drawing, image palettes, upscaling, color modes
- `js/grid.js`: cel grid timeline, layer lock
- `js/groups.js`: selection commands, copy merged, multi-layer move, layer groups
- `js/changelog.js`: in-app changelog (reads `CHANGELOG.md`)
- `js/float.js`: canvas-first layout; styles at the end of `css/style.css`

Many files wrap the global `ui()`; a later script sees the earlier changes.

## Build
- Minify each `js/*.js`, `sw.js` and `css/*.css` with `esbuild --minify --target=chrome76`, without bundling; keep `js/config.js` as is.
- Single file: inline CSS, scripts, fonts and images into `index.html`, and set `var CHANGELOG_TEXT` to the changelog text.
- Bump `js/version.js` for every release (it is the offline cache key).

## Open items
- Nothing since 1.45.1 is confirmed pushed, deployed or tested on Chrome 76 or a phone.
- `SITE_URL` still points to the old Vercel address; needs the Render URL (and Supabase redirect URL).
- `manifest.webmanifest` holds the app name separately.
- Floating layout: new; the menu button just shows the old toolbar; panels cannot be moved; phones keep the old layout.
- Layer lock does not block menu or keyboard edits. Groups cannot be nested or renamed.
- "Convert to palette colors" is not a true indexed mode.
- Ideas not built: GIF and Aseprite import, reference layers, tilemaps, pen pressure, APNG export, color range select.
