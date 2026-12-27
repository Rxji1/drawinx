# Drawinx

A browser-based pixel art and animation editor. No build step or dependencies.

## Run

Open `index.html`, keeping the folders together. The in-app **Guide** and **Keys** buttons cover usage.

To install it as an offline app, host the folder over https, open it once, then choose **Install** or **Add to Home Screen**. This does not work from `file://`.

## Structure

- `index.html`: markup and script order
- `css/style.css`: layout and themes
- `fonts/`: bundled Silkscreen font and its license
- `js/`: app scripts (`version.js` holds the version)
- `js/share.js`: live share (view only); include in every source zip
- `vercel.json`: Vercel URL settings; include in every source zip
- `js/home.js`: start menu and workspaces
- `js/cloud.js`, `js/pack.js`: cloud saves and their compressed format
- `supabase-setup.sql`: storage bucket and access rules, run once in Supabase
- `js/account.js`: sign up, log in, log out (Supabase Auth, publishable key only)
- `js/loader.js`, `img/loading.gif`: loading screen
- `sw.js`: offline cache
- `CHANGELOG.md`: release history

## Compatibility: Chrome 76 first

The editor is used on a Chromebook with Chrome 76. Every change must work there; this comes before using newer features.

- CSS: no flex `gap` (use margins), `:has()`, `:is()`, `:where()`, `inset` or `aspect-ratio`.
- JavaScript: no `?.`, `??`, `||=`, `&&=`, `??=`, `.at()`, `replaceAll()`, `replaceChildren()`, `Promise.any()` or `structuredClone()`. One unsupported syntax error stops the whole script.
- Check any other newer feature for Chrome 76 support before using it. If it is only cosmetic, make sure the app still looks right without it.
- A test in a current browser does not prove Chrome 76 works; check on the Chromebook before release.
- Grid `gap` is fine; only flex `gap` is missing in Chrome 76.

## Making changes

- Reuse existing code and handle edge cases: undo/redo, saving, selections, small screens.
- Add new scripts to both `index.html` and `sw.js`.
- Test in a browser before release.
- Deliver a single-file `.html` (CSS and JS inlined) and a source `.zip`.

## Versioning

Versions are `MAJOR.MINOR.PATCH`:

- **MAJOR**: older saved projects no longer open
- **MINOR**: new features
- **PATCH**: fixes and small tweaks

For each release, update `js/version.js`, add a `CHANGELOG.md` entry, and name files `pixel-editor-vX.Y.Z`. Keep entries to one line per change under **Added**, **Changed**, **Fixed** or **Removed**.

## Deploying

Live at https://nixlet.vercel.app (Vercel project `nixlet`). To keep deploys quick:

- Send only the changed files; reference unchanged files from the last deployment by SHA1 and size.
- Deploy straight to production, then compare file hashes. Fix or roll back at once if any differ.
- Keep the live share view code in its own `js/viewer.js` (not split yet; add it to `index.html` and `sw.js`) so small changes don't resend all of `share.js`.
- Faster still: put the project in a GitHub repo connected to `nixlet`, so pushing changes deploys them.
