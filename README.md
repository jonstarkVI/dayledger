# Day Ledger: setup guide

## 1. Put it on GitHub
1. Create a free account at github.com, then click New repository. Name it `dayledger`, leave it Public, and click Create.
2. Click "uploading an existing file", drag in EVERYTHING from this folder (index.html, sw.js, manifest.webmanifest, and the css, js, fonts and icons folders), and click Commit changes.

## 2. Hosting: Cloudflare Pages
The repo is connected to Cloudflare Pages, which serves https://dayplanner365.pages.dev and redeploys on every commit. No build command is needed.

## 3. Updating
Replace the changed files on GitHub in one commit. Raise the number in `const V='dl-vNN'` at the top of sw.js on every release, or installed copies keep the old files.
When you add a new file, also add it to the `FILES` list in sw.js. Open the app online, close it and reopen it to get the new version.

## 4. Android app (optional)
Package the Cloudflare link at pwabuilder.com, then replace `.well-known/assetlinks.json` with the one from that zip. Keep the signing key.

## Google sign-in
1. In Google Cloud Console, create a project and enable the Google Drive API.
2. Set up the OAuth consent screen with the scopes `drive.appdata`, `openid`, `email` and `profile`.
3. Create an OAuth client ID of type "Web application" and add `https://dayplanner365.pages.dev` under Authorised JavaScript origins.
4. Paste the client ID into `GOOGLE_CLIENT_ID` at the top of `js/sync.js`.

## Your data
Stored on the phone. If you sign in with Google, it also syncs to a hidden folder in your Google Drive. Use Settings (gear icon) > Backup & restore > Save backup now and then.
The line under the title warns you when a backup is overdue (7+ days) or when the phone refuses to save. After "Save backup", open Downloads and check the file is really there. "Share backup" (where the phone supports it) lets you send it straight to Drive or email.
Uninstalling the app or clearing its data erases it.

## Files
- `index.html`: page markup only
- `css/styles.css`: all styling; each theme only changes colours
- `js/store.js`: categories, state, saving and loading
- `js/summary.js`: donut chart, category details, stats
- `js/time-picker.js`: clock and wheel
- `js/views.js`: Day, Week and Month screens
- `js/entries.js`: saving entries, CSV export
- `js/sync.js`: Google sign-in and Drive sync
- `js/voice.js`: voice entry
- `js/gamma.js`, `css/gamma.css`: the Gamma theme (its Day screen, entry sheet and swipes)
- `js/app.js`: taps, settings, backup, startup (scripts load in the order listed in index.html)
- `sw.js`: offline cache (bump the version on every release)