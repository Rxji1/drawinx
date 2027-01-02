# Changelog

## 1.72.0 (2027-01-02)

### Added

- Drag swatches along a row or column to copy a color, then Gradient to blend the ends.
- Alt-click sets a swatch, Ctrl-drag moves it, Ctrl-scroll resizes swatches.
- Draggable symmetry handles.
- Grid block size.
- Color wheel with a V slider.
- Alpha slider in the HSV sliders panel.

### Changed

- Related tools are grouped under one toolbar button.
- Right-click deletes a swatch. Shift + right-click opens the swatch menu.

## 1.71.0 (2027-01-01)

### Added

- Drop-in brush animation, now the default, with a button to switch back to Pop.

## 1.70.2 (2026-12-31)

### Fixed

- The round brush draws again at size 1.

## 1.70.1 (2026-12-31)

### Fixed

- The brush preview updates as soon as the size or shape changes.

## 1.70.0 (2026-12-31)

### Added

- Round brush, with a Square option in the brush options.

### Changed

- Panel collapse buttons show on hover.
- Brush options collapse the same way as other panels.

## 1.69.1 (2026-12-30)

### Fixed

- The selected swatch ring is no longer cut off.
- Added space under New palette, and removed the blank area under small palettes.

## 1.69.0 (2026-12-30)

### Added

- Hold a tool key to use it until release.
- Two-finger tap to undo on touch screens.
- Back asks for a second press; swipe back is blocked.

### Changed

- Pinch and Ctrl-scroll zoom smoothly.
- Layout timers pause while the app is hidden.

## 1.68.1 (2026-12-30)

### Changed

- Swatches grow with the panel width, at most 7 to a row.

## 1.68.0 (2026-12-30)

### Added

- Rename button for palettes.

### Fixed

- Swatch rows fill the panel width, with no leftover space on the right.

## 1.67.2 (2026-12-30)

### Fixed

- More colors palette no longer uses a grid, to stop its swatches showing blank under the sliders (check on Chrome 76).

### Changed

- Larger swatches on desktop (26px).

## 1.67.1 (2026-12-30)

### Fixed

- Shade ramp steps are evenly spaced in lightness, including bright base colors.

## 1.67.0 (2026-12-30)

### Changed

- Shade ramp hue shift: warm shadows move through red to purple, highlights stay warm and soft.

## 1.66.1 (2026-12-30)

### Changed

- Palette swatches are larger squares with smaller gaps.

## 1.66.0 (2026-12-30)

### Changed

- Smaller palette swatches, six to a row.

## 1.65.0 (2026-12-30)

### Added

- Right-click a swatch to delete or change it.

## 1.64.1 (2026-12-30)

### Fixed

- Lightest shades no longer turn a wrong color at high strength in the shade ramp.

## 1.64.0 (2026-12-30)

### Added

- Base color picker in the shade ramp.

## 1.63.2 (2026-12-30)

### Fixed

- Hue shift in the shade ramp now works on gray and white.

## 1.63.1 (2026-12-30)

### Changed

- Combined palplus.js and tidy.js into helpers.js.

## 1.63.0 (2026-12-30)

### Added

- Stray pixel finder in the View menu.
- Shade ramp preview with shade count, strength and hue shift.

### Changed

- Color menu grouped into Colors and Palette, and tall menus scroll.

### Removed

- Duplicate Sort by hue button.

## 1.62.0 (2026-12-30)

### Added

- Shade ramp maker.
- Palette sorting by hue or brightness, and color names.
- Preview background choices.
- Checker size setting (default 16px).

## 1.61.0 (2026-12-30)

### Changed

- Checkered backgrounds use 16x16 pixel squares, like Aseprite (sprites 16px or smaller keep 1px squares).

## 1.60.1 (2026-12-29)

### Fixed

- Guide and Changelog windows open in the center instead of sticking to the bottom.

## 1.60.0 (2026-12-29)

### Added

- Aseprite (.ase, .aseprite) import.
- Clipping masks.
- 13 dither patterns.

## 1.59.5 (2026-12-28)

### Changed

- The live share call button floats like the other panels.

### Fixed

- The host sees the request when a viewer asks to draw.

## 1.59.4 (2026-12-28)

### Fixed

- Guide window keeps its Close button on screen, has a close button at the top and stays centered.

## 1.59.3 (2026-12-28)

### Fixed

- Pixel grid lines show again (1.59.2 erased them on each redraw).

## 1.59.2 (2026-12-28)

### Fixed

- Pixel grid lines are drawn on the canvas itself, for Chromebooks where they did not show.

## 1.59.1 (2026-12-28)

### Fixed

- The + button lists every extra tool, so new tools can be pinned to the toolbar.

## 1.59.0 (2026-12-28)

### Added

- Curve, contour, spray and jumble tools.
- Radial symmetry.
- Color cycling with preview and frame creation.
- Bead pattern export.
- Basic tilemap editor with PNG and JSON export.

## 1.58.2 (2026-12-28)

### Fixed

- Chromebook: Ctrl-click picks a color and Ctrl-drag cuts from a selection; hints no longer name keys it lacks.

## 1.58.1 (2026-12-28)

### Changed

- The color picker palette scrolls without a scrollbar.

## 1.58.0 (2026-12-28)

### Changed

- Palette from image keeps exact pixel art colors, keeps small accents in photos, merges near-copies and sorts by hue.
- The color picker shows the whole palette in a scrolling list.

## 1.57.0 (2026-12-28)

### Added

- Layer, flip and merge shortcuts, with shortcuts shown in tooltips.
- Two-finger canvas movement and steadier pinch zoom.
- Collapsible bars.
- A guide to every tool and menu command.

### Changed

- Flat buttons on desktop and clearer tool icons.

### Fixed

- Pixel grid lines no longer go missing with screen scaling.
- Voice calls can use a relay between different devices.

## 1.56.0 (2026-12-28)

### Added

- Import GIF, in the Sprite menu, opens an animation as a new sprite.
- Zoom in and zoom out buttons in the floating layout.

### Changed

- The color picker tool has its own eyedropper icon.

### Fixed

- The FPS button in the bottom bar opens its list again.

## 1.55.0 (2026-12-28)

### Added

- A + button on the toolbar to add or remove Select, Oval, Wand, Lasso and Shade.

## 1.54.6 (2026-12-28)

### Fixed

- The toolbar, color picker and timeline can't be made shorter than their contents.

## 1.54.5 (2026-12-28)

### Fixed

- The sprite tab bar, timeline and bottom bar can't be made narrower than their contents.

## 1.54.4 (2026-12-28)

### Fixed

- Switching from the phone layout to wide screen shows the floating layout instead of broken old controls.

## 1.54.3 (2026-12-28)

### Removed

- The Classic layout switch on desktop.

### Fixed

- A saved Classic or floating choice no longer stops phones from using the phone layout.

## 1.54.2 (2026-12-28)

### Fixed

- Tool buttons are centered in the left bar at any width.

## 1.54.1 (2026-12-28)

### Fixed

- The Hue slider and the More colors panel follow the color picker's custom width and no longer cover it.
- The palette no longer hides behind the sliders in More colors.

## 1.54.0 (2026-12-28)

### Added

- The color picker and bottom bar can be resized in the floating layout.

### Changed

- Bars resize by dragging their edges, shown by the cursor, instead of by square handles.

## 1.53.0 (2026-12-28)

### Added

- Drag handles to resize the toolbar, timeline and sprite tab bar in the floating layout, with minimum sizes.
- An arrow that collapses the brush options.

### Changed

- Sprites show as tabs side by side in the floating layout, with rename and close on the open one.

### Fixed

- The canvas can be moved in the floating layout with the new hand button.
- The preview window can be dragged and resized in the floating layout.

## 1.52.2 (2026-12-28)

### Changed

- The floating layout’s menu is one labelled list.
- The floating layout’s timeline shows only layers, frames and six actions.

## 1.52.1 (2026-12-28)

### Fixed

- The floating layout’s canvas area follows the theme instead of staying light.
- The installed app no longer starts with a fixed dark navy title bar and splash screen.

## 1.52.0 (2026-12-28)

### Changed

- Desktop layout rebuilt to match the canvas-first mockup. Other tools are under Menu > More tools.

## 1.51.0 (2026-12-28)

### Changed

- Canvas-first layout: the menu button opens a compact menu; Classic layout moved into it.

### Added

- Zoom level button at the top right. Press it to reset the zoom.

### Fixed

- Locked layers are no longer changed by nudge, clear, cut, paste or the main menu edits.

## 1.50.0 (2026-12-28)

### Changed

- Canvas-first desktop layout with floating panels and a slim timeline. The classic layout is still available.

### Added

- HANDOFF.md, notes for continuing development.

## 1.49.0 (2026-12-28)

### Added

- Select layer contents, outer outline and inner edge.
- Copy merged.
- Shift+click layers to move them together.
- Layer groups.

## 1.48.0 (2026-12-28)

### Changed

- Timeline redesigned as a cel grid with icon buttons and tags above frame numbers.

### Added

- First and last frame buttons, and a lock for each layer.

## Changes since 1.45.1

- Color picker: Sliders mode for hue, saturation and brightness, with number boxes.
- Shortcuts work again after using a number box, slider or menu.
- Tap draw also works with Dither, Select, Lasso and Move.
- Wrap drawing, palette from image, smooth upscale 2x and 3x, grayscale mode and palette conversion.
- Rotate by angle uses RotSprite.
- Renamed to Sprixel; `js/config.js` sets the app name and site URL.
- Removed unused hosting and tool config files and the readme's deploying section.

Line counts compare the readable source with 1.45.1 (this readme not counted).

| File | Added | Removed |
|---|---|---|
| `.npmrc` (deleted) | 0 | 1 |
| `CHANGELOG.md` | 60 | 0 |
| `_headers` (deleted) | 0 | 3 |
| `css/mobile.css` | 4 | 0 |
| `css/style.css` | 19 | 0 |
| `index.html` | 3 | 1 |
| `js/account.js` | 1 | 1 |
| `js/added2.js` | 10 | 3 |
| `js/color.js` | 36 | 0 |
| `js/config.js` (new) | 5 | 0 |
| `js/controls.js` | 17 | 0 |
| `js/extras.js` (new) | 107 | 0 |
| `js/home.js` | 1 | 1 |
| `js/taplock.js` | 10 | 10 |
| `js/version.js` | 1 | 1 |
| `manifest.webmanifest` | 2 | 2 |
| `sw.js` | 1 | 1 |
| `vercel.json` (deleted) | 0 | 1 |
| **Total** | **277** | **25** |

## 1.47.0 (2026-12-27)

### Added

- Wrap drawing, palette from image, smooth upscale 2x and 3x, grayscale mode and palette conversion.

### Changed

- Rotate by angle uses RotSprite.
- Split the readme into readme.md and instructions.md.

## 1.46.6 (2026-12-27)

### Added

- `js/config.js` sets the app name and site URL.

### Fixed

- The start menu and installed app now say Sprixel.

## 1.46.5 (2026-12-27)

### Changed

- The page title is now Sprixel.

## 1.46.4 (2026-12-27)

### Changed

- Added a minified build.

### Removed

- Unused hosting and tool config files.

## 1.46.3 (2026-12-27)

### Changed

- Tap draw also works with Dither, Select, Lasso and Move.

## 1.46.2 (2026-12-27)

### Fixed

- Keyboard shortcuts work again after using a number box, slider or menu.

## 1.46.1 (2026-12-27)

### Added

- Number boxes for typing hue, saturation and brightness.

## 1.46.0 (2026-12-27)

### Added

- The color picker can switch between the color square and hue, saturation and brightness sliders.

## 1.45.1 (2026-12-27)

### Fixed

- The Hand tool shows the open hand around the canvas too, and the closed hand while dragging.

## 1.45.0 (2026-12-27)

### Added

- Save workspaces to the cloud, compressed, and open or delete them from the start menu.

## 1.44.0 (2026-12-27)

### Added

- Log in and log out from the start menu.

### Changed

- Signing up logs you in right away when email confirmation is off.

## 1.43.0 (2026-12-27)

### Added

- Sign up with an email and password from the start menu.

### Fixed

- Message boxes no longer show a Cancel button that was meant to be hidden.

## 1.42.1 (2026-12-27)

### Fixed

- The canvas position, reference picture and Trace setting are saved between visits.

## 1.42.0 (2026-12-27)

### Added

- The Hand tool moves the canvas freely; double-click to center it.

## 1.40.2 (2026-12-27)

### Fixed

- The bar under the canvas no longer slides under a widened color panel.

## 1.40.1 (2026-12-27)

### Fixed

- The bar under the canvas can be scrolled sideways with the mouse wheel or by dragging it.
- The bar under the canvas has room above and below its buttons, so its scrollbar no longer covers them.
- Tap draw no longer flashes the canvas outline during a normal drag.

## 1.40.0 (2026-12-27)

### Added

- Rotate a selection by dragging the round knob on it. Shift snaps to 15 degrees.

### Fixed

- The bar under the canvas could reach into the palette column.

## 1.39.0 (2026-12-27)

### Added

- Tap draw (U): tap to start a stroke, move freely, tap again to stop.

## 1.38.4 (2026-12-27)

### Fixed

- Closing the layers grid after resizing the bottom bar left an empty space.

## 1.38.3 (2026-12-27)

### Fixed

- Resizing the top bar left a dark block above the palette and tool bars.

## 1.38.2 (2026-12-27)

### Changed

- Resizable bars stop at a minimum size that fits their contents.
- Side bars always leave part of the canvas showing.
- Resize handles have a visible mark, and change color at the limit.

## 1.38.1 (2026-12-27)

### Fixed

- Widening the left bar covered the first sprite tab and left a gap beside the color picker.
- The tool bar could not be scrolled on short screens.

## 1.38.0 (2026-12-26)

### Added

- The top, side and bottom bars can be resized and overlay the canvas.

## 1.37.0 (2026-12-26)

### Added

- Multiple palettes with a New palette button.
- Q saves the current color to the palette.

## 1.36.0 (2026-12-26)

### Changed

- The reference image is now a movable, resizable window; the canvas overlay is optional (Trace).

## 1.35.0 (2026-12-26)

### Fixed

- GIF export of large sprites crashed; it is now compressed and capped at 2048 pixels.
- Very wide sprite sheets came out blank.
- Large sprites now autosave.

## 1.34.0 (2026-12-26)

### Changed

- Undo shares unchanged cels and has a memory limit, so large animations use far less memory.
- Faster Shade, Lock alpha, linked cels and timelapse.

## 1.33.0 (2026-12-26)

### Changed

- Canvas width and height can each be 1 to 512.
- Canvas size button in the quick bar.

## 1.32.0 (2026-12-26)

### Added

- Shade tool: moves pixels along a color ramp.
- Brush size buttons, [ and ] keys, sizes up to 16.

### Fixed

- Pixel-perfect could erase part of the current stroke.
- White sparkles could look like blank pixels while holding the brush.

## 1.31.0 (2026-12-26)

### Added

- Quick bar under the canvas for common Edit and Effects commands.
- Phone layout: floating button that opens Edit and effects.

## 1.30.0 (2026-12-26)

### Changed

- Timelapse records every drawing automatically; save it as a video at any time, with length and size choices.

### Removed

- Record/stop button and the key labels in timelapse videos.

## 1.29.1 (2026-12-26)

### Fixed

- Phone layout: load error, and empty Edit, Effects, Draw, Color, Layer and Frame controls.
- Undo or redo during playback could break the animation.
- GIF export with very many colors could write a bad palette.
- Number keys no longer error with a short palette.
- Resizing, scaling, cropping and live share keep frame identity and cel links.
- Replace color works while Move or Text is selected.

## 1.29.0 (2026-12-26)

### Added

- Move tool for a layer, all layers or all frames.
- Text tool with a built-in pixel font.
- Dithering brush.
- Linked cels.

## 1.28.0 (2026-12-25)

### Added

- Live share viewers can watch the host test a sprite in the playground.

## 1.27.2 (2026-12-25)

### Fixed

- Editor could stay locked after switching tabs or apps in the middle of a stroke.

## 1.27.1 (2026-12-25)

### Fixed

- Viewers could keep seeing the canvas after the host left; they now see that the host is gone.

## 1.27.0 (2026-12-25)

### Added

- Live share restarts on the same link after the host reloads, and viewers reconnect by themselves.

## 1.26.2 (2026-12-25)

### Fixed

- Text overflowed the Share button and the drawing chip in the toolbar.

## 1.26.1 (2026-12-25)

### Changed

- The host’s list of people drawing is now a toolbar chip, so it no longer covers the canvas.

## 1.26.0 (2026-12-25)

### Added

- Undo and redo history is kept after a reload.

## 1.25.1 (2026-12-25)

### Fixed

- View-only button icons took on the backdrop color.

## 1.25.0 (2026-12-25)

### Added

- Switch between the phone and wide screen layouts; the choice is remembered.

## 1.24.0 (2026-12-25)

### Changed

- New view-only screen with floating buttons, a status chip and rounded bottom controls.

## 1.23.1 (2026-12-25)

### Fixed

- Live share controls covered the floating buttons and tool dock on phones.

## 1.23.0 (2026-12-25)

### Added

- Phone layout: full-screen canvas, floating buttons, tool dock, size slider and bottom-sheet menu.

## 1.22.0 (2026-12-24)

### Changed

- Approved live share viewers now get the full editor: all tools, menus, layers and frames, synced both ways.

## 1.21.1 (2026-12-24)

### Fixed

- A viewer's own strokes now appear at once instead of after a round trip to the host.

## 1.21.0 (2026-12-24)

### Added

- Drawing together: the host can let a live share viewer draw with pencil, eraser and fill.

## 1.20.1 (2026-12-24)

### Changed

- The font is cached and no longer downloaded again on each reload.

## 1.20.0 (2026-12-24)

### Added

- A reload returns to the screen you were on, with the same tool, zoom and bottom bar.

## 1.19.4 (2026-12-24)

### Changed

- Scrollbars stay hidden until you scroll, then hide again.

## 1.19.3 (2026-12-24)

### Fixed

- Empty strip above the bottom bar when it was collapsed or hidden.

## 1.19.2 (2026-12-24)

### Fixed

- Guide window could stick to the bottom of the screen instead of the center.

## 1.19.1 (2026-12-24)

### Changed

- Inputs, selects, color wells, checkboxes and sliders share one size and follow the theme.
- Frame rate is a themed stepper with minus and plus buttons.

### Fixed

- Missing gap between menu labels and their dropdowns.

## 1.19.0 (2026-12-24)

### Added

- Custom theme with a live preview.

### Changed

- Silkscreen font is built into the app, so it works offline.

### Fixed

- Missing spacing in menus, dialogs, tabs and the timeline on Chrome 76.

## 1.18.1 (2026-12-24)

### Changed

- The app is now named Drawinx.

## 1.18.0 (2026-12-24)

### Added

- Loading screen with an animation and pixel spinner while the editor starts.

## 1.17.2 (2026-12-24)

### Fixed

- Start menu spacing on older browsers such as Chrome 76.

## 1.17.1 (2026-12-24)

### Changed

- Start menu restyled to match the editor, with pixel icons, framed panels, a palette strip and a status bar.
- The Menu button is now a house icon.

## 1.17.0 (2026-12-24)

### Added

- Start menu with Continue, New workspace, Recent works and Open sprite file.
- Workspaces: separate sets of sprite tabs, with the last opened one listed beside the menu.

## 1.16.1 (2026-12-24)

### Fixed

- Title bar color now follows the selected theme.
- Guide describes New and Save correctly with sprite tabs.

## 1.16.0 (2026-12-24)

### Added

- Mint, Lavender, Peach, Forest, Plum and Handheld themes.

## 1.15.0 (2026-12-24)

### Fixed

- Selections, lasso trail, mirror guides and picked color now show in view mode.

## 1.14.0 (2026-12-24)

### Added

- Viewers see the icon of the tool the host is using.

## 1.13.0 (2026-12-24)

### Changed

- Scrollbars are thicker, colored and have a track.

## 1.12.0 (2026-12-24)

### Added

- Viewers can see the host’s cursor.

## 1.11.0 (2026-12-24)

### Added

- Pixel scrollbars on scrollable areas.

### Fixed

- Brush pop animation now shows in view mode.

## 1.10.0 (2026-12-24)

### Changed

- Live share sends only changed pixels, up to 25 times a second, to reduce brush delay.

## 1.9.0 (2026-12-24)

### Changed

- New voice call sheet with participant cards, avatars and labelled controls.

## 1.8.0 (2026-12-24)

### Added

- Hang up button, and a request badge for the host.

### Changed

- Call and viewer controls are now floating, blurred pixel pills.
- Viewers can ask again after being declined or removed.

## 1.7.0 (2026-12-24)

### Added

- Sound for the host on a voice request, and for the viewer when accepted.

### Changed

- The mic starts on when you join voice chat.

### Fixed

- Viewers who leave are removed from the voice list and viewer count.

## 1.6.0 (2026-12-24)

### Added

- Voice chat in live share, with host approval, per-person volume and mute, and mute all.

## 1.5.0 (2026-12-24)

### Added

- Live share viewers get zoom, fit, backdrop and full screen controls.

### Changed

- New live share viewer layout with clearer connection status.

## 1.4.0 (2026-12-24)

### Added

- Choose the name at the end of the live share link.

## 1.3.1 (2026-12-24)

### Fixed

- Live share viewers get an error and a Retry button instead of staying on "Connecting...".

## 1.3.0 (2026-12-24)

### Added

- Live share (view only) by link.

## 1.2.0 (2026-12-24)

### Changed

- Right-click uses the second color only while S is held.

## 1.1.1 (2026-12-24)

### Fixed

- Preview window size no longer resets when drawing.

## 1.1.0 (2026-12-24)

### Added

- Movable, resizable preview window; double-click resets it.

## 1.0.0 (2026-12-24)

First release under the new versioning; follows build v55.

### Added

- `CHANGELOG.md` and a single version number, shown in the Guide title.

### Changed

- Rewrote the readme.
- Offline cache is now versioned, and old caches are removed.
