# Sprixel: handoff notes (v1.54.0, 2026-12-28)

Read `instructions.md` (Chrome 76 rules, versioning, commit format) and `CHANGELOG.md` first.

## Owner's workflow
- Repo `Rxji1/drawinx`, branch `master`. Local folder `/sdcard/sprixel` (Android shell). Hosting: render.com.
- Tests on a Chromebook (Chrome 76 is the target).
- Releases: readable source zip, minified zip (to deploy), single-file `.html`.
- Commit message: version, then one line per change.

## Changes in 1.52.0
The owner wants the desktop layout to look **exactly** like `Canvas_first__slim_timeline.png`. 1.51.0 was rejected for not matching.

- `js/float.js` rewritten: own panels that pass presses to the original controls, which are hidden. Sizes are the mockup's pixels divided by 1.886 (1366x768).
- `css/style.css`: canvas-first block at the end replaced.
- `js/bg.js`: 16 checker squares across in this layout.
- Extra tools: Menu > More tools. Full palette: More colors.
- From 1.51.0: layer lock also blocks nudge, clear, cut, paste and main menu edits (`js/grid.js`).

## Changes in 1.52.1
- The menu is a new list (`#fList`, submenus in `#fSub`) built in `js/float.js` from the hidden toolbar, so new toolbar entries appear in it.
- Still old-styled: dialogs, sprite tabs popup, More colors popup, layers grid.

## Changes in 1.53.0
The owner asked to purge the classic layout.
- Removed the layout switch, `js/panels.js` (resizable bars) and grip styles.
- The old toolbar, tool rail and bars stay in the DOM, hidden: the new layout passes presses to them and phones (`body.mob`) use them. Do not delete them without replacing both.

## Changes in 1.54.0
The owner wants phone users to be able to use the desktop layout.
- `js/float.js` now builds on phones too and follows `body.mob` as the layout is switched.
- Narrow (700px) and short (560px) screen rules are at the end of `css/style.css`.
- Tested in headless Chromium with phone sizes only, not on a real phone.

## Checked
- Headless current Chromium, 1366x768: screenshot compared with the mockup; drawing, color, frame and layout switch tests; no page errors.
- **Not** checked: Chrome 76, phone, shorter windows, offline cache.

## Build status
- Made: source zip and single-file `.html` (scripts not minified).
- **Not made: minified zip** (no esbuild available). Minify `js/*.js`, `sw.js`, `css/*.css` with `esbuild --minify --target=chrome76`, no bundling; keep `js/config.js` as is.

## Code notes
- Script load order matters (`index.html`, `sw.js`). Many files wrap the global `ui()`.
- `js/float.js` is the canvas-first layout; its styles are at the end of `css/style.css`.

## Open items
- Nothing since 1.45.1 is confirmed pushed, deployed or tested on Chrome 76 or a phone.
- `SITE_URL` in `js/config.js` still points to Vercel; needs the Render URL (and Supabase redirect URL).
- `manifest.webmanifest` holds the app name separately.
- Canvas-first panels cannot be moved; phones keep the old layout.
- Lock does not cover commands added with `kit.add` (upscale, convert colors, move all layers), imports, text, or undo.
- Groups cannot be nested or renamed. "Convert to palette colors" is not a true indexed mode.
- Ideas not built: GIF and Aseprite import, reference layers, tilemaps, pen pressure, APNG export, color range select.
