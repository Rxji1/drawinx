# Sprixel: handoff notes (v1.58.2, 2026-12-28)

Read `instructions.md` (Chrome 76 rules, versioning, commit message format) and `CHANGELOG.md` first.

## Owner's workflow
- Repo: `Rxji1/drawinx`, branch `master`. Local folder: `/sdcard/sprixel` (Android shell). Hosting: render.com.
- Tests on a Chromebook (Chrome 76 is the target).
- Each release so far: readable source zip, minified zip (to deploy), single-file `.html`.
- Commit message: version, then one line per change.

## State: 1.68.1
- 1.68.1: swatches grow with the panel, max 7 per row (`fill` in js/fsize.js). Not tested on Chrome 76.
- 1.68.0: palette rename button; swatches sized to fill each row. Not tested on Chrome 76.
- 1.67.2: blank More colors palette under the Sliders picker, switched from grid to flex wrap. Cause not reproduced; not tested on Chrome 76.
- 1.60.1: the Guide and Changelog dialogs are full screen with a centered inner box. Not tested on Chrome 76.
- 1.58.2: Ctrl-click/Ctrl-drag stand in for Alt on Chromebook (ChromeOS remaps Alt-click). Not tested on a Chromebook.
- 1.58.1: no scrollbar on the picker palette (skipped in js/scroll.js). Not tested on Chrome 76.
- 1.58.0: smarter image palette (`imagePalette` in js/extras.js), scrolling picker palette. Not tested on Chrome 76.
- 1.57.0: js/desk.js (shortcuts, trackpad, tooltips, folding bars, grid overlay, guide). TURN relay added for calls, untested across devices. Not tested on Chrome 76.
- 1.56.0: GIF import (js/gifin.js), zoom buttons, eyedropper icon. Not tested on Chrome 76.
- 1.55.0: + button adds the other tools to the toolbar (saved in pixel-float-tools). Not tested on Chrome 76.
- 1.54.6: resizable bars take their minimum height from their contents. Not tested on Chrome 76.
- 1.54.5: resizable bars take their minimum width from their contents. Not tested on Chrome 76.
- 1.54.4: the floating layout follows the phone/wide switch. Not tested on a real phone.
- 1.54.3: removed the Classic layout switch; desktop is always floating. Phones keep their layout.
- 1.54.2: tool buttons centered in the left bar. Not yet tested on Chrome 76.
- 1.54.1: More colors panel (with the Hue slider) follows the picker width. Not yet tested on Chrome 76.
- Built on 1.52.0 (rebuilt from the 1.50.0 source; the old 1.53.0 and 1.54.x builds are dropped).
- 1.52.1: the floating layout's canvas area follows the theme.
- 1.52.2: simple labelled menu; timeline shows only layers, frames and six actions.
- 1.53.0: hand button, preview drag, side-by-side sprite tabs, collapsible brush options, resizable bars (`js/fsize.js`). Versions continue from 1.53.0 (owner's choice); earlier builds numbered 1.52.3 to 1.55.0 are folded into it.
- 1.54.0: bars resize from their edges (cursor only, no visible handles); color picker and bottom bar added. Owner confirmed 1.53.0 works, apart from disliking the square handles.
- Owner's direction: keep the floating layout simple; dark only from a dark theme or the system setting.
- OPEN BUG (older): on Chrome 76, 1.54.0 showed bare old controls and no canvas. Cause unknown.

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
- Floating layout: new; panels cannot be moved; phones keep the old layout.
- Groups cannot be nested or renamed.
- "Convert to palette colors" is not a true indexed mode.
- Ideas not built: Aseprite import, reference layers, tilemaps, pen pressure, APNG export, color range select.
