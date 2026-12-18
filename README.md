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
If an update seems stuck, raise the number in `const V='dl-v19'` at the top of sw.js (e.g. to `dl-v20`).
When you add a new file to the app, also add it to the `FILES` list in sw.js, or it will not work offline.
No APK rebuild is needed.

## Moving to Vercel (optional)
No file changes are needed. Import the GitHub repo in Vercel, set Framework Preset to "Other", leave the build command empty and the output directory blank.
The new address is a different site as far as the phone is concerned, so before switching: Save backup on the old address, then Restore on the new one.
An APK made for the old address keeps opening the old address. Rebuild it with PWABuilder using the new link, and make sure `.well-known/assetlinks.json` matches the new APK's package name and signing key.

## Google sign-in (cloud sync)
Optional. Without it the app works exactly as before. With it, your data is also kept in a hidden app folder in your own Google Drive and syncs between devices. There is no server: the phone talks to Google directly.

### One-time setup in Google Cloud Console
1. Go to console.cloud.google.com and create a project (any name, e.g. `dayledger`).
2. APIs & Services > Library > search "Google Drive API" > Enable.
3. Google Auth Platform (older name: OAuth consent screen) > Get started. App name `Day Ledger`, your email as support and contact email, Audience = External.
4. Data Access > Add or remove scopes. Add `.../auth/drive.appdata`, `openid`, `email` and `profile`. These are non-sensitive scopes, so Google should not ask you to go through app verification (the page shows each scope's category, check it says non-sensitive).
5. Audience > Publish app (status "In production"). Leave it in "Testing" and Google signs everyone out every 7 days and allows only 100 listed test users. Publishing is fine without verification for non-sensitive scopes: people may see an "unverified app" notice if you ever add sensitive ones, not before.
6. Clients > Create client > Application type "Web application".
   - Authorized JavaScript origins: your exact site address, e.g. `https://something.netlify.app` (https, no trailing slash, no path). Add `http://localhost:8080` too if you test on your computer.
   - Authorized redirect URIs: leave empty, this flow doesn't use any.
7. Copy the Client ID (ends in `.apps.googleusercontent.com`) and paste it into the first line of `js/sync.js`. A client ID is public, it is fine to commit it. Upload, commit, done.
Changing the Netlify site name, adding a custom domain or moving to Vercel means a new address: add it to the Authorized JavaScript origins, or sign-in will fail with "origin_mismatch". Because the data now lives in your Google account and not at the address, moving no longer needs backup and restore as long as you are signed in.

### How it behaves
- First sign-in: if there is no file in Drive yet, one is created from the data already on the phone, so nothing you tracked before is lost. If a file exists (second device), the two are merged: entries are matched by id, and the most recently edited copy wins. Deletes are remembered (for 90 days) so a deleted entry doesn't come back from another device.
- Saving: every change is stored on the phone first, then uploaded about 3 seconds after your last change. Offline, changes wait and go up when the connection returns. The line under the title shows the state (synced, syncing, offline with changes waiting, paused).
- Opening the app and returning to it also pulls changes made on other devices.
- Token expiry: Google's access token lasts about an hour, and a browser-only app can't get a long-lived refresh token. When the token runs out, sync pauses and the line says "tap here to reconnect". Your next tap anywhere gets a fresh token (Google's window flashes and closes by itself if nothing needs approving). Nothing is lost while paused: changes stay on the phone and upload after reconnecting. Pop-ups only open from a tap, which is why this can't happen silently in the background.
- If the Drive file is damaged or unreadable, sync stops and nothing is overwritten. Settings then offers "Replace the Drive copy with this phone's data".
- Sign out (Settings > Google sync). It tries one last upload, then asks:
  - Keep the data on this phone (default): the app keeps working locally, sync stops. Signing in again with the same account resumes. Signing in with a different account asks whether to add the leftover data to that account or discard it, so one person's data is never silently pushed into someone else's Drive.
  - Remove the data from this phone: clears entries, phone times and categories here (theme and settings stay). Your copy in Drive is untouched. If there are unsynced changes you must tap twice.
- To disconnect the app completely: myaccount.google.com/permissions > Day Ledger > Delete all connections. To delete the Drive copy: Google Drive > Settings > Manage apps > Day Ledger > Delete hidden app data.
- The short-lived token is kept in this browser's storage so reopening the app within the hour doesn't need a tap. It only reaches this app's hidden Drive folder and your account name, and sign-out removes it.
- Clocks: "most recent edit wins" uses each phone's clock, so keep automatic date and time on.
- If you build the APK with PWABuilder, test the sign-in window inside the APK itself. It works in Chrome and installed-from-Chrome PWAs, but I could not test it inside the packaged Android app.

## Your data
Stored on the phone only. Use Settings (gear icon) > Backup & restore > Save backup now and then.
The line under the title warns you when a backup is overdue (7+ days) or when the phone refuses to save. After "Save backup", open Downloads and check the file is really there. "Share backup" (where the phone supports it) lets you send it straight to Drive or email.
Uninstalling the app or clearing its data erases it.

## Files
- `index.html`: page markup only
- `css/styles.css`: all styling; each theme only changes colours
- `js/app.js`: all app logic
- `js/sync.js`: Google sign-in and Google Drive sync (loads before app.js)
- `sw.js`: offline cache (bump the version on every release)