# Day Ledger: setup guide

## 1. Put it on GitHub
1. Create a free account at github.com, then click New repository. Name it `dayledger`, leave it Public, and click Create.
2. Click "uploading an existing file", drag in EVERYTHING from this folder (index.html, sw.js, manifest.webmanifest, and the css, js, fonts and icons folders), and click Commit changes.

## 2. Link Netlify to GitHub (auto-updates)
1. Sign up at netlify.com with your GitHub account.
2. Add new site, then Import an existing project, then GitHub, then pick `dayledger`.
3. Leave the build command empty and set Publish directory to `/`. Click Deploy.
4. You get a link like https://something.netlify.app. Open it in Chrome on your phone to test.
   Tip: Site configuration > Change site name to make the link nicer. Pick it once and keep it, because your data belongs to this address.

## 3. Make the APK
1. Go to pwabuilder.com and paste your Netlify link.
2. Click Package for stores, then Android, and keep the defaults. Choose "Other Android / sideload" if it asks for a store.
3. Download the zip. Inside is a signed .apk (keep the signing key file safe, you need it for future rebuilds).
4. Copy the .apk to your phone, open it, and allow "install unknown apps" when asked.

## 4. Updating later
Edit/replace the changed files on GitHub (Add file > Upload files, or open a file and click the pencil), then Commit.
Netlify redeploys in about a minute. Open the app with internet, then reopen it once, and you have the new version.
If an update seems stuck, raise the number in `const V='dl-v20'` at the top of sw.js (e.g. to `dl-v21`).
When you add a new file to the app, also add it to the `FILES` list in sw.js, or it will not work offline.
No APK rebuild is needed.

## Moving to Vercel (optional)
No file changes are needed. Import the GitHub repo in Vercel, set Framework Preset to "Other", leave the build command empty and the output directory blank.
The new address is a different site as far as the phone is concerned, so before switching: Save backup on the old address, then Restore on the new one.
An APK made for the old address keeps opening the old address. Rebuild it with PWABuilder using the new link, and make sure `.well-known/assetlinks.json` matches the new APK's package name and signing key.

## Your data
Stored on the phone only. Use Settings (gear icon) > Backup & restore > Save backup now and then.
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
- `js/app.js`: taps, settings, backup, startup (scripts load in the order listed in index.html)
- `sw.js`: offline cache (bump the version on every release)